"""Generate original, synthesized demo audio previews for the Curator Mode prototype.

No copyrighted recordings are used. Each mood is a short looping instrumental sketch
(about 20 seconds) rendered with numpy, then encoded to MP3 with ffmpeg.
"""
from __future__ import annotations

import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 22050
OUT = Path(__file__).resolve().parents[1] / "public" / "audio"
TMP = OUT / "_wav"
OUT.mkdir(parents=True, exist_ok=True)
TMP.mkdir(parents=True, exist_ok=True)

rng = np.random.default_rng(7)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def adsr(n, a=0.01, d=0.05, s=0.6, r=0.1):
    env = np.ones(n) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n)
    env[:na] = np.linspace(0, 1, na, endpoint=False)
    if n > na + nd:
        env[na : na + nd] = np.linspace(1, s, nd, endpoint=False)
    if n > nr:
        env[-nr:] *= np.linspace(1, 0, nr)
    return env


def sine(freq, dur, amp=0.3, vib=0.0, wave_type="sine"):
    t = np.arange(int(dur * SR)) / SR
    phase = 2 * np.pi * freq * t
    if vib:
        phase += vib * np.sin(2 * np.pi * 5.2 * t)
    if wave_type == "saw":
        sig = 2 * ((phase / (2 * np.pi)) % 1) - 1
    elif wave_type == "square":
        sig = np.sign(np.sin(phase)) * 0.7
    elif wave_type == "tri":
        sig = 2 * np.abs(2 * ((phase / (2 * np.pi)) % 1) - 1) - 1
    else:
        sig = np.sin(phase)
    return sig * amp


def pluck(freq, dur=0.5, amp=0.25, bright=3.0):
    t = np.arange(int(dur * SR)) / SR
    env = np.exp(-t * 7)
    sig = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t) * np.exp(-t * 12)
    sig += 0.18 * np.sin(2 * np.pi * freq * bright * t) * np.exp(-t * 18)
    return sig * env * amp


def pad(freq, dur, amp=0.12):
    t = np.arange(int(dur * SR)) / SR
    sig = (
        np.sin(2 * np.pi * freq * t)
        + 0.5 * np.sin(2 * np.pi * freq * 1.004 * t + 0.3)
        + 0.25 * np.sin(2 * np.pi * freq * 2 * t)
    )
    env = np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.6)
    return sig * env * amp


def kick(dur=0.28, amp=0.9):
    t = np.arange(int(dur * SR)) / SR
    f = 130 * np.exp(-t * 28) + 42
    phase = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(phase) * np.exp(-t * 18) * amp


def snare(dur=0.2, amp=0.35, seed=1):
    r = np.random.default_rng(seed)
    t = np.arange(int(dur * SR)) / SR
    noise = r.normal(0, 1, len(t))
    noise = np.convolve(noise, [0.25, 0.5, 0.25], mode="same")
    return (0.55 * noise * np.exp(-t * 22) + 0.3 * np.sin(2 * np.pi * 185 * t) * np.exp(-t * 28)) * amp


def hat(dur=0.06, amp=0.12, seed=2):
    r = np.random.default_rng(seed)
    t = np.arange(int(dur * SR)) / SR
    noise = r.normal(0, 1, len(t))
    noise = np.convolve(noise, [0.2, -0.5, 0.3, -0.2, 0.2], mode="same")
    return noise * np.exp(-t * 55) * amp


def clap(amp=0.35, seed=3):
    t = np.arange(int(0.22 * SR)) / SR
    r = np.random.default_rng(seed)
    env = np.exp(-t * 26)
    for delay in (0.0, 0.018, 0.036):
        env += 0.5 * np.exp(-np.maximum(t - delay, 0) * 45) * (t >= delay)
    return r.normal(0, 1, len(t)) * env * 0.3 * amp


def add(buf, sig, start, gain=1.0):
    s = int(start * SR)
    e = min(len(buf), s + len(sig))
    if s >= len(buf):
        return
    buf[s:e] += sig[: e - s] * gain


def chords(buf, bar, prog, wave_type="sine", amp=0.11, dur=1.8, octave=0, tremolo=0.0):
    for idx, (root, intervals) in enumerate(prog):
        t0 = bar * idx
        for iv in intervals:
            f = midi(root + octave + iv)
            if wave_type == "pad":
                sig = pad(f, dur, amp)
            elif wave_type == "pluck":
                sig = pluck(f, min(0.8, dur), amp * 0.9)
            else:
                sig = sine(f, dur, amp, wave_type=wave_type) * adsr(len(sine(f, dur, 1, wave_type=wave_type)), 0.03, 0.2, 0.55, 0.4)
            add(buf, sig, t0, 1.0)


def bassline(buf, bar, notes, dur=0.42, amp=0.26, shape="sine"):
    for idx, note in enumerate(notes):
        f = midi(note)
        sig = sine(f, dur, amp, wave_type=shape) * adsr(int(dur * SR), 0.01, 0.08, 0.7, 0.08)
        add(buf, sig, bar * idx, 1.0)


def drums(buf, beat, pattern, length, kick_amp=0.75, snare_amp=0.3, hat_amp=0.08, clap_amp=0.0):
    steps = int(length / (beat / 4))
    for s in range(steps):
        t = s * beat / 4
        step = s % 16
        if pattern.get("kick") and step in pattern.get("kick", []):
            add(buf, kick(amp=kick_amp), t)
        if pattern.get("snare") and step in pattern.get("snare", []):
            add(buf, snare(amp=snare_amp, seed=s + 1), t)
        if pattern.get("clap") and step in pattern.get("clap", []):
            add(buf, clap(amp=clap_amp, seed=s + 5), t)
        if pattern.get("hat") and step in pattern.get("hat", []):
            add(buf, hat(amp=hat_amp, seed=s + 3), t)
        if pattern.get("openhat") and step in pattern.get("openhat", []):
            add(buf, hat(dur=0.18, amp=hat_amp * 1.3, seed=s + 9), t)


def pluck_arp(buf, bar, seq, amp=0.15, step=0.25, dur=0.5, octave=0, pan=0.0):
    for i, note in enumerate(seq):
        if note is None:
            continue
        add(buf, pluck(midi(note + octave), dur, amp), i * step, 1.0)


def finish(name, buf, fade=0.3):
    peak = np.max(np.abs(buf)) or 1.0
    buf = buf / peak * 0.85
    # subtle stereo widener: delay right channel slightly
    delay = int(0.011 * SR)
    left = buf
    right = np.concatenate([np.zeros(delay), buf[:-delay]]) * 0.95
    stereo = np.stack([left, right], axis=1)
    fade_n = int(fade * SR)
    stereo[-fade_n:] *= np.linspace(1, 0, fade_n)[:, None]
    stereo[:400] *= np.linspace(0, 1, 400)[:, None]
    pcm = (np.clip(stereo, -1, 1) * 32767).astype(np.int16)
    wav = TMP / f"{name}.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    return wav


def make_warm_groove():
    bpm = 94
    beat = 60 / bpm
    total = beat * 32  # 8 bars ~20.4s
    buf = np.zeros(int((total + 2) * SR))
    prog = [(53, [0, 4, 7, 11]), (50, [0, 3, 7, 10]), (46, [0, 4, 7, 11]), (48, [0, 4, 7, 10])]
    chords(buf, beat * 4, prog * 2, "pluck", amp=0.19, dur=1.4)
    chords(buf, beat * 4, prog * 2, "pad", amp=0.035, dur=3.4, octave=12)
    bassline(buf, beat * 1, [41, 41, 41, 43, 41, 41, 46, 48, 41, 41, 41, 43, 46, 46, 44, 43] * 2, dur=0.5, amp=0.3, shape="tri")
    drums(buf, beat, {"kick": [0, 7, 10], "snare": [4, 12], "hat": [0, 2, 4, 6, 8, 10, 12, 14], "openhat": [14]}, total, 0.65, 0.26, 0.07)
    return finish("warm_groove", buf)


def make_party():
    bpm = 118
    beat = 60 / bpm
    total = beat * 32
    buf = np.zeros(int((total + 2) * SR))
    prog = [(48, [0, 4, 7]), (53, [0, 4, 7]), (45, [0, 4, 7]), (55, [0, 4, 7])]
    for rep in range(2):
        for i, (root, ints) in enumerate(prog):
            t0 = rep * beat * 16 + i * beat * 4
            for s in range(8):
                if s % 2 == 0:
                    for iv in ints:
                        add(buf, sine(midi(root + 12 + iv), 0.16, 0.13, wave_type="saw") * np.exp(-np.arange(int(0.16 * SR)) / SR * 9), t0 + s * beat / 2, 0.7)
    bassline(buf, beat * 1, [36, 36, 41, 41, 36, 36, 43, 43, 33, 33, 38, 38, 33, 33, 43, 43] * 2, dur=0.3, amp=0.34, shape="saw")
    drums(buf, beat, {"kick": [0, 4, 8, 12], "clap": [4, 12], "hat": [0, 2, 4, 6, 8, 10, 12, 14], "openhat": [2, 6, 10, 14]}, total, 0.8, 0.0, 0.08, 0.4)
    return finish("party_funk", buf)


def make_indie():
    bpm = 108
    beat = 60 / bpm
    total = beat * 32
    buf = np.zeros(int((total + 2) * SR))
    arp = [64, 67, 71, 74, 71, 67, 64, 67, 62, 66, 69, 74, 69, 66, 62, 66, 59, 62, 66, 71, 66, 62, 59, 62, 55, 59, 62, 67, 62, 59, 55, 59]
    pluck_arp(buf, 0, arp, amp=0.21, step=beat / 2, dur=0.45)
    chords(buf, beat * 4, [(52, [0, 4, 7, 11]), (50, [0, 4, 7, 9]), (47, [0, 4, 7, 11]), (48, [0, 4, 7])], "pad", amp=0.045, dur=3.2)
    bassline(buf, beat, [40, 40, 40, 40, 38, 38, 38, 38, 35, 35, 35, 35, 36, 36, 36, 36] * 2, dur=0.65, amp=0.22, shape="tri")
    drums(buf, beat, {"kick": [0, 8], "snare": [4, 12], "hat": [2, 6, 10, 14], "clap": [4, 12]}, total, 0.55, 0.22, 0.05, 0.15)
    return finish("indie_sun", buf)


def make_dreamy():
    bpm = 84
    beat = 60 / bpm
    total = beat * 28
    buf = np.zeros(int((total + 2) * SR))
    prog = [(57, [0, 4, 7, 11]), (54, [0, 4, 7, 11]), (50, [0, 4, 7, 10]), (52, [0, 4, 7, 11])]
    chords(buf, beat * 4, prog * 2, "pad", amp=0.085, dur=3.9)
    chords(buf, beat * 4, prog * 2, "pluck", amp=0.08, dur=1.2, octave=24)
    bassline(buf, beat * 2, [33, 33, 38, 38, 31, 31, 36, 36, 34, 34, 38, 38, 36, 36, 39, 39], dur=1.2, amp=0.22, shape="sine")
    drums(buf, beat, {"kick": [0, 10], "snare": [8], "hat": [4, 12], "clap": [8]}, total, 0.45, 0.14, 0.04, 0.14)
    return finish("dreamy_pop", buf)


def make_bollywood():
    bpm = 98
    beat = 60 / bpm
    total = beat * 32
    buf = np.zeros(int((total + 2) * SR))
    prog = [(50, [0, 3, 7, 10]), (55, [0, 4, 7, 10]), (48, [0, 4, 7, 11]), (53, [0, 4, 7, 10])]
    chords(buf, beat * 4, prog * 2, "pad", amp=0.055, dur=3.5)
    chords(buf, beat * 4, prog * 2, "pluck", amp=0.10, dur=1.1, octave=12)
    # flute-like lead with vibrato
    lead = [(74, 2), (77, 2), (79, 2), (77, 1), (74, 1), (72, 2), (74, 2), (77, 3), (74, 1), (72, 2), (69, 2), (67, 2), (69, 2), (72, 2), (74, 4)]
    t = 0.0
    for note, beats in lead * 2:
        dur = beats * beat * 0.48
        if t + dur > total:
            break
        sig = sine(midi(note), dur, 0.15, vib=0.08) * adsr(int(dur * SR), 0.04, 0.08, 0.75, 0.12)
        add(buf, sig, t)
        t += beats * beat * 0.5
    # dhol-ish pattern
    for bar_i in range(8):
        t0 = bar_i * beat * 4
        for pos, f, amp in [(0, 78, 0.6), (0.5, 155, 0.25), (1.0, 72, 0.45), (1.75, 155, 0.25), (2.0, 78, 0.55), (2.5, 150, 0.22), (3.0, 72, 0.4), (3.5, 155, 0.28)]:
            tt = np.arange(int(0.22 * SR)) / SR
            fcur = 35 + f * np.exp(-tt * 22)
            sig = np.sin(2 * np.pi * np.cumsum(fcur) / SR) * np.exp(-tt * 14) * amp
            add(buf, sig, t0 + pos * beat)
    bassline(buf, beat, [38, 38, 38, 43, 43, 43, 36, 36, 36, 41, 41, 41, 43, 43, 45, 43] * 2, dur=0.52, amp=0.25, shape="tri")
    return finish("desi_warm", buf)


def make_romance():
    bpm = 72
    beat = 60 / bpm
    total = beat * 24
    buf = np.zeros(int((total + 2) * SR))
    prog = [(53, [0, 4, 7, 11, 14]), (50, [0, 4, 7, 10, 14]), (46, [0, 4, 7, 11, 14]), (48, [0, 4, 7, 11, 14])]
    for rep in range(2):
        for i, (root, ints) in enumerate(prog):
            t0 = rep * beat * 12 + i * beat * 3
            for k, iv in enumerate(ints):
                add(buf, pluck(midi(root + 12 + iv), 1.6, 0.13, bright=2.0), t0 + k * 0.08)
                add(buf, pluck(midi(root + 12 + iv), 1.4, 0.07, bright=3.0), t0 + beat * 1.5 + k * 0.08)
    chords(buf, beat * 3, prog * 2, "pad", amp=0.055, dur=3.4, octave=12)
    bassline(buf, beat * 1.5, [41, 38, 34, 36, 41, 38, 34, 36, 41, 38, 34, 36, 41, 38, 34, 36], dur=1.0, amp=0.18, shape="sine")
    return finish("romance_piano", buf)


def make_anthem():
    bpm = 126
    beat = 60 / bpm
    total = beat * 32
    buf = np.zeros(int((total + 2) * SR))
    roots = [40, 43, 45, 38]
    for rep in range(2):
        for i, r in enumerate(roots):
            t0 = rep * beat * 16 + i * beat * 4
            for iv in (0, 7, 12):
                f = midi(r + iv)
                t = np.arange(int(beat * 3.9 * SR)) / SR
                ph = 2 * np.pi * f * t
                sig = (2 * ((ph / (2 * np.pi)) % 1) - 1) * 0.10
                sig = np.tanh(sig * 3.5) * adsr(len(t), 0.02, 0.05, 0.9, 0.25)
                add(buf, sig, t0)
    bassline(buf, beat, [40, 40, 43, 40, 38, 38, 43, 38, 45, 45, 43, 45, 38, 38, 40, 43] * 2, dur=0.33, amp=0.28, shape="saw")
    drums(buf, beat, {"kick": [0, 4, 8, 12, 14], "snare": [4, 12], "hat": [0, 2, 4, 6, 8, 10, 12, 14]}, total, 0.9, 0.42, 0.09)
    return finish("anthem_rock", buf)


def make_lofi():
    bpm = 78
    beat = 60 / bpm
    total = beat * 28
    buf = np.zeros(int((total + 2) * SR))
    prog = [(53, [0, 3, 7, 10]), (49, [0, 4, 7, 11]), (50, [0, 3, 7, 10]), (48, [0, 3, 7, 10])]
    chords(buf, beat * 4, prog * 2, "pluck", amp=0.17, dur=1.3)
    chords(buf, beat * 4, prog * 2, "pad", amp=0.035, dur=3.7, octave=12)
    bassline(buf, beat * 1, [41, 41, 41, 41, 37, 37, 37, 37, 38, 38, 38, 38, 36, 36, 36, 36] * 2, dur=0.7, amp=0.25, shape="tri")
    drums(buf, beat, {"kick": [0, 8], "snare": [4, 12], "hat": [2, 6, 10, 14]}, total, 0.55, 0.2, 0.05)
    noise = rng.normal(0, 0.006, len(buf))
    buf += noise
    return finish("lofi_study", buf)


def make_synthwave():
    bpm = 100
    beat = 60 / bpm
    total = beat * 32
    buf = np.zeros(int((total + 2) * SR))
    arp = [45, 52, 57, 60, 64, 60, 57, 52, 48, 52, 57, 60, 64, 60, 57, 52, 43, 50, 55, 59, 62, 59, 55, 50, 41, 48, 53, 57, 60, 57, 53, 48]
    for rep in range(2):
        for i, n in enumerate(arp):
            t0 = rep * beat * 16 + i * beat / 2
            sig = sine(midi(n + 12), 0.22, 0.11, wave_type="saw") * np.exp(-np.arange(int(0.22 * SR)) / SR * 10)
            add(buf, sig, t0)
    chords(buf, beat * 4, [(45, [0, 3, 7]), (48, [0, 4, 7]), (43, [0, 4, 7]), (41, [0, 4, 7])] * 2, "pad", amp=0.045, dur=3.7, octave=12)
    bassline(buf, beat, [33, 33, 33, 33, 36, 36, 36, 36, 31, 31, 31, 31, 29, 29, 29, 29] * 2, dur=0.42, amp=0.32, shape="saw")
    drums(buf, beat, {"kick": [0, 8], "snare": [4, 12], "hat": [2, 6, 10, 14], "clap": [4, 12]}, total, 0.65, 0.25, 0.05, 0.12)
    return finish("synth_nights", buf)


def make_radio():
    bpm = 122
    beat = 60 / bpm
    total = beat * 32
    buf = np.zeros(int((total + 2) * SR))
    seq = [57, 64, 69, 64, 60, 64, 69, 64, 62, 65, 69, 65, 60, 65, 69, 65, 55, 62, 67, 62, 59, 62, 67, 62, 57, 64, 69, 64, 60, 64, 69, 64] * 2
    pluck_arp(buf, 0, seq, amp=0.16, step=beat / 2, dur=0.3, octave=12)
    bassline(buf, beat, [33, 33, 33, 33, 33, 33, 33, 33, 38, 38, 38, 38, 38, 38, 38, 38, 31, 31, 31, 31, 31, 31, 31, 31, 29, 29, 29, 29, 29, 29, 29, 29] * 2, dur=0.24, amp=0.3, shape="saw")
    drums(buf, beat, {"kick": [0, 4, 8, 12], "clap": [4, 12], "hat": [0, 2, 4, 6, 8, 10, 12, 14], "openhat": [2, 6, 10, 14]}, total, 0.72, 0.0, 0.07, 0.3)
    return finish("radio_morning", buf)


MAKERS = [
    ("warm_groove", make_warm_groove),
    ("party_funk", make_party),
    ("indie_sun", make_indie),
    ("dreamy_pop", make_dreamy),
    ("desi_warm", make_bollywood),
    ("romance_piano", make_romance),
    ("anthem_rock", make_anthem),
    ("lofi_study", make_lofi),
    ("synth_nights", make_synthwave),
    ("radio_morning", make_radio),
]


def main():
    import imageio_ffmpeg

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    for name, fn in MAKERS:
        wav = fn()
        mp3 = OUT / f"{name}.mp3"
        cmd = [ffmpeg, "-y", "-loglevel", "error", "-i", str(wav), "-codec:a", "libmp3lame", "-b:a", "96k", str(mp3)]
        subprocess.run(cmd, check=True)
        print("rendered", mp3.name, round(mp3.stat().st_size / 1024), "KB")


if __name__ == "__main__":
    main()
