import React from 'react';
import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { useStore } from '../store';
import { SONG_BY_ID, fmtDuration } from '../data/seed';
import { SongArt } from './ui';

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
}

export default function PlayerBar() {
  const { player, progress, duration, togglePlay, nextTrack, prevTrack, seek, stopPlayer } = useStore();
  if (!player.trackId) return null;
  const song = SONG_BY_ID[player.trackId];
  if (!song) return null;
  const total = duration || 20;
  const pct = Math.min(100, Math.max(0, (progress / total) * 100));
  const canNext = player.index < player.queue.length - 1;

  const onSeekKey = (e) => {
    if (!duration) return;
    if (e.key === 'ArrowRight') seek(Math.min(1, (progress + 5) / duration));
    if (e.key === 'ArrowLeft') seek(Math.max(0, (progress - 5) / duration));
  };

  return (
    <div className="player-bar" role="region" aria-label="Audio player">
      <div className="player-left">
        <SongArt song={song} size={46} />
        <div className="player-meta">
          <div className="player-title">{song.title}</div>
          <div className="player-artist">{song.artist}</div>
        </div>
        <span className={`player-badge ${player.isPreview ? 'is-preview' : ''}`}>
          {player.isPreview ? 'Preview' : 'Playing'}
        </span>
      </div>

      <div className="player-center">
        <div className="player-controls">
          <button type="button" className="player-icon-btn" onClick={prevTrack} aria-label="Previous track">
            <SkipBack size={19} fill="currentColor" />
          </button>
          <button type="button" className="player-play-btn" onClick={togglePlay} aria-label={player.isPlaying ? 'Pause' : 'Play'}>
            {player.isPlaying ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
          </button>
          <button
            type="button"
            className="player-icon-btn"
            onClick={nextTrack}
            disabled={!canNext}
            aria-label="Next track"
          >
            <SkipForward size={19} fill="currentColor" />
          </button>
        </div>
        <div className="player-progress">
          <span>{fmtTime(progress)}</span>
          <div
            className="progress-track"
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(total)}
            aria-valuenow={Math.round(progress)}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              seek((e.clientX - rect.left) / rect.width);
            }}
            onKeyDown={onSeekKey}
          >
            <div className="progress-fill" style={{ width: `${pct}%` }}>
              <span className="progress-thumb" />
            </div>
          </div>
          <span>{fmtTime(total)}</span>
        </div>
      </div>

      <div className="player-right">
        <div className="player-context">
          <span className="player-context-label">{player.isPreview ? 'Suggestion preview · not added' : 'Playing from'}</span>
          <span className="player-context-name">{player.context}</span>
        </div>
        <button type="button" className="player-icon-btn" onClick={stopPlayer} aria-label="Close player">
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
