import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Compass,
  Copy,
  Download,
  ListMusic,
  Lock,
  MessageSquareText,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Undo2,
  UserRound,
  Users,
  XCircle,
} from 'lucide-react';
import { useStore, getAccess } from '../store';
import { SONGS, SONG_BY_ID, USER_BY_ID, timeAgo } from '../data/seed';
import { Modal, ModalHeader, SongArt } from './ui';

/* ---------------------------------- Review ON ---------------------------------- */
export function ReviewOnModal({ playlist, onConfirm, onClose }) {
  return (
    <Modal onClose={onClose} size="sm" labelledBy="review-on-title">
      <ModalHeader
        icon={<ShieldCheck size={22} />}
        eyebrow="Review additions"
        title="Let them add. You stay in charge."
        subtitle={
          <>
            Turn this on for <b>{playlist.title}</b> only. Your other playlists stay exactly as they are.
          </>
        }
        onClose={onClose}
        id="review-on-title"
      />
      <div className="modal-body">
        <div className="explain-steps">
          <div className="explain-step">
            <span className="explain-num">1</span>
            <div>
              <strong>Friends still add songs</strong>
              <p>They tap “Suggest for review” instead of dropping a track straight into the playlist.</p>
            </div>
          </div>
          <div className="explain-step">
            <span className="explain-num">2</span>
            <div>
              <strong>Nothing plays until you decide</strong>
              <p>Suggestions wait together in one queue. They never enter the track list or playback first.</p>
            </div>
          </div>
          <div className="explain-step">
            <span className="explain-num">3</span>
            <div>
              <strong>One tap. Five-second undo.</strong>
              <p>Approve or decline from the queue. Changed your mind? Undo before the toast disappears.</p>
            </div>
          </div>
        </div>
        <div className="modal-callout">
          <Lock size={15} /> Off by default. You can switch it off anytime — no questions asked.
        </div>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Not now
        </button>
        <button type="button" className="btn btn-primary" onClick={onConfirm}>
          <ShieldCheck size={16} /> Turn on review
        </button>
      </div>
    </Modal>
  );
}

/* --------------------------------- Review OFF ---------------------------------- */
export function ReviewOffModal({ playlist, pendingCount, onChoose, onClose }) {
  const s = pendingCount === 1 ? 'song' : 'songs';
  return (
    <Modal onClose={onClose} size="sm" labelledBy="review-off-title">
      <ModalHeader
        icon={<ShieldAlert size={22} />}
        eyebrow="Review additions"
        title={`Turn off review for ${playlist.title}?`}
        subtitle={
          pendingCount > 0
            ? `${pendingCount} ${s} still waiting. Choose what happens to them — nothing gets left in limbo.`
            : 'New songs from collaborators will join this playlist straight away. You can turn review back on anytime.'
        }
        onClose={onClose}
        id="review-off-title"
      />
      <div className="modal-body">
        {pendingCount > 0 ? (
          <div className="choice-stack">
            <button type="button" className="choice-card choice-approve" onClick={() => onChoose('add_all')}>
              <span className="choice-icon">
                <CheckCircle2 size={22} />
              </span>
              <span className="choice-copy">
                <strong>Add all {pendingCount} &amp; turn off</strong>
                <span>They join the playlist now. Contributors are notified that their song was added.</span>
              </span>
              <ArrowRight size={18} />
            </button>
            <button type="button" className="choice-card choice-decline" onClick={() => onChoose('discard_all')}>
              <span className="choice-icon">
                <XCircle size={22} />
              </span>
              <span className="choice-copy">
                <strong>Discard all {pendingCount} &amp; turn off</strong>
                <span>They won’t be added. Contributors are told it wasn’t added — no reason needed.</span>
              </span>
              <ArrowRight size={18} />
            </button>
          </div>
        ) : (
          <div className="choice-stack">
            <button type="button" className="choice-card choice-decline" onClick={() => onChoose('off')}>
              <span className="choice-icon">
                <Users size={22} />
              </span>
              <span className="choice-copy">
                <strong>Turn off review</strong>
                <span>Anyone you invite can add songs directly. You can still remove them later.</span>
              </span>
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={() => onChoose('keep')}>
          Keep review on
        </button>
      </div>
    </Modal>
  );
}

/* -------------------------------- Song Search --------------------------------- */
const GENRE_TABS = [
  { id: 'all', label: 'All' },
  { id: 'bollywood', label: 'Bollywood' },
  { id: 'pop', label: 'Pop' },
  { id: 'rock', label: 'Rock' },
  { id: 'chill', label: 'Chill' },
];

function matchesGenre(song, tab) {
  if (tab === 'all') return true;
  const g = `${song.genre} ${song.album}`.toLowerCase();
  if (tab === 'bollywood') return /bollywood|hindi|sufi|telugu/.test(g);
  if (tab === 'pop') return /pop|r&b|funk|disco|soul|hip-hop/.test(g);
  if (tab === 'rock') return /rock|metal|anthem|new wave/.test(g);
  if (tab === 'chill') return /indie|dream|sufi|soul|acoustic|romance/.test(g) || ['t1', 't3', 't4', 't5', 't10', 't11', 't12', 't14', 't19', 't20', 't28', 't31', 't32'].includes(song.id);
  return true;
}

export function SongSearchModal({ playlist, onClose, onAdded }) {
  const { state, dispatch, currentUser } = useStore();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all');

  const isOwner = playlist.ownerId === currentUser.id;
  const owner = USER_BY_ID[playlist.ownerId];
  const reviewOnForContributor = playlist.reviewEnabled && !isOwner;

  const inPlaylist = useMemo(() => new Set(playlist.tracks.map((t) => t.songId)), [playlist.tracks]);
  const pendingSongIds = useMemo(
    () =>
      new Set(
        state.suggestions
          .filter((s) => s.playlistId === playlist.id && s.status === 'pending')
          .map((s) => s.songId)
      ),
    [state.suggestions, playlist.id]
  );
  const pendingCount = pendingSongIds.size;
  const queueFull = reviewOnForContributor && pendingCount >= 100;
  const today = new Date().toDateString();
  const mineToday = state.suggestions.filter(
    (s) => s.suggestedBy === currentUser.id && new Date(s.createdAt).toDateString() === today
  ).length;
  const remaining = Math.max(0, 20 - mineToday);
  const limitReached = reviewOnForContributor && remaining <= 0;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = SONGS.filter((song) => {
      if (!matchesGenre(song, tab)) return false;
      if (!q) return true;
      return `${song.title} ${song.artist} ${song.album} ${song.genre}`.toLowerCase().includes(q);
    });
    return filtered
      .map((song, i) => ({ song, i, blocked: inPlaylist.has(song.id) || pendingSongIds.has(song.id) }))
      .sort((a, b) => Number(a.blocked) - Number(b.blocked) || a.i - b.i)
      .map((x) => x.song);
  }, [query, tab, inPlaylist, pendingSongIds]);

  const handleAdd = (song) => {
    if (inPlaylist.has(song.id) || pendingSongIds.has(song.id) || queueFull || limitReached) return;
    dispatch({ type: 'ADD_SUGGESTION', playlistId: playlist.id, songId: song.id });
    onAdded(reviewOnForContributor ? 'suggested' : 'added', song);
  };

  return (
    <Modal onClose={onClose} size="md" labelledBy="song-search-title" className="song-modal">
      <ModalHeader
        icon={reviewOnForContributor ? <Send size={21} /> : <Plus size={22} />}
        eyebrow={playlist.title}
        title={reviewOnForContributor ? 'Suggest a song' : `Add to ${playlist.title}`}
        subtitle={
          reviewOnForContributor
            ? `${owner.name} will review your suggestion before it joins. Nothing plays until then.`
            : isOwner && playlist.reviewEnabled
            ? 'As the owner, your additions join right away. Collaborators’ suggestions still wait for your approval.'
            : 'Songs you add join the playlist right away.'
        }
        onClose={onClose}
        id="song-search-title"
      />
      <div className="song-search-bar">
        <Search size={18} />
        <input
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search songs, artists or albums"
          aria-label="Search songs, artists or albums"
        />
        {query && (
          <button type="button" className="search-clear" onClick={() => setQuery('')}>
            Clear
          </button>
        )}
      </div>
      <div className="song-filter-row">
        <div className="chip-row" role="tablist" aria-label="Filter by genre">
          {GENRE_TABS.map((g) => (
            <button
              type="button"
              key={g.id}
              role="tab"
              aria-selected={tab === g.id}
              className={`chip ${tab === g.id ? 'is-active' : ''}`}
              onClick={() => setTab(g.id)}
            >
              {g.label}
            </button>
          ))}
        </div>
        {reviewOnForContributor && (
          <span className={`limit-pill ${limitReached ? 'is-warn' : ''}`}>
            {remaining} of 20 suggestions left today
          </span>
        )}
      </div>

      {reviewOnForContributor && (queueFull || limitReached) && (
        <div className="inline-alert">
          <ShieldAlert size={16} />
          {queueFull
            ? `The review queue is full (100). Try again after ${owner.name} clears some suggestions.`
            : 'Daily limit reached — you can suggest up to 20 songs a day. Try again tomorrow.'}
        </div>
      )}
      {!reviewOnForContributor && !isOwner && !playlist.reviewEnabled && (
        <div className="inline-alert inline-alert-soft">
          <Users size={16} /> Open collaboration — songs join straight away here.
        </div>
      )}

      <div className="song-list" role="list">
        {visible.length === 0 && (
          <div className="song-empty">
            <Search size={22} />
            <p>No songs match “{query}”.</p>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setQuery('');
                setTab('all');
              }}
            >
              Reset search
            </button>
          </div>
        )}
        {visible.map((song) => {
          const alreadyIn = inPlaylist.has(song.id);
          const alreadyPending = pendingSongIds.has(song.id);
          const disabled = queueFull || limitReached;
          return (
            <div className={`song-row ${alreadyIn || alreadyPending ? 'is-blocked' : ''}`} key={song.id} role="listitem">
              <SongArt song={song} size={46} />
              <div className="song-row-copy">
                <div className="song-row-title">
                  {song.title}
                  {song.explicit && <span className="explicit-tag" title="Explicit">E</span>}
                </div>
                <div className="song-row-sub">
                  {song.artist} <span className="dot">·</span> {song.album}
                </div>
              </div>
              <span className="song-row-time">{Math.floor(song.duration / 60)}:{String(song.duration % 60).padStart(2, '0')}</span>
              {alreadyIn ? (
                <span className="song-status">
                  <Check size={14} /> In playlist
                </span>
              ) : alreadyPending ? (
                <span className="song-status song-status-wait">
                  <Clock3 size={14} /> Already suggested
                </span>
              ) : (
                <button
                  type="button"
                  className="btn btn-add"
                  onClick={() => handleAdd(song)}
                  disabled={disabled}
                  aria-label={`${reviewOnForContributor ? 'Suggest' : 'Add'} ${song.title} by ${song.artist}`}
                >
                  {reviewOnForContributor ? <Send size={14} /> : <Plus size={15} />}
                  {reviewOnForContributor ? 'Suggest' : 'Add'}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="modal-foot-note">
        <span>
          {reviewOnForContributor
            ? 'Songs already in the playlist or waiting in the queue are blocked here.'
            : 'Owner additions skip the queue. Collaborators still follow the review setting.'}
        </span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

/* --------------------------------- Demo Guide --------------------------------- */
export function DemoGuideModal({ onClose, onStartAs }) {
  return (
    <Modal onClose={onClose} size="md" labelledBy="guide-title">
      <ModalHeader
        icon={<Compass size={22} />}
        eyebrow="Prototype demo · about 2 minutes"
        title="Try Curator Mode in two roles"
        subtitle="No login needed. Everything runs in your browser and saves locally on this device."
        onClose={onClose}
        id="guide-title"
      />
      <div className="modal-body">
        <div className="guide-grid">
          <div className="guide-step">
            <span className="guide-num">1</span>
            <div>
              <strong>Owner · open Flat 4</strong>
              <p>Review additions is on. Open the <b>Review queue</b> and press preview on any suggestion.</p>
            </div>
          </div>
          <div className="guide-step">
            <span className="guide-num">2</span>
            <div>
              <strong>Owner · decide in one tap</strong>
              <p>Approve or decline a song. Changed your mind? Hit <b>Undo</b> within five seconds.</p>
            </div>
          </div>
          <div className="guide-step">
            <span className="guide-num">3</span>
            <div>
              <strong>Contributor · suggest + withdraw</strong>
              <p>Switch to <b>Mohit</b> (top right), open Flat 4 → <b>Your suggestions</b>, suggest a song, then withdraw it.</p>
            </div>
          </div>
          <div className="guide-step">
            <span className="guide-num">4</span>
            <div>
              <strong>Close the loop</strong>
              <p>Back as Aisha, approve Mohit’s song. Switch to Mohit to see the notification and <b>Added</b> status.</p>
            </div>
          </div>
        </div>
        <div className="guide-callout">
          <MessageSquareText size={18} />
          <div>
            <strong>Then tell us what you think.</strong>
            <p>Open <b>Pilot feedback</b> from the sidebar or profile menu. Five quick questions, two minutes.</p>
          </div>
        </div>
        <p className="guide-note">
          Demo catalog uses familiar song titles for realism; every audio preview is an original synthesized loop, not a commercial
          recording. Personas, playlists and suggestions are illustrative.
        </p>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
        <button type="button" className="btn btn-soft" onClick={() => onStartAs('contributor')}>
          <UserRound size={16} /> Start as contributor
        </button>
        <button type="button" className="btn btn-primary" onClick={() => onStartAs('owner')}>
          <ShieldCheck size={16} /> Start as owner
        </button>
      </div>
    </Modal>
  );
}

/* ------------------------------- Pilot Feedback ------------------------------- */
function csvEscape(value) {
  const s = value === null || value === undefined ? '' : String(value);
  return `"${s.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
}

function downloadCSV(rows, prefix = 'curator_mode_pilot_feedback') {
  const headers = ['id', 'createdAt', 'testerName', 'roleTested', 'ease', 'useIntent', 'curation', 'comment', 'profileUsed', 'eventCount'];
  const lines = [headers.join(',')];
  rows.forEach((r) => {
    lines.push(
      [
        r.id || '',
        r.createdAt || '',
        r.testerName || '',
        r.roleTested || '',
        r.ease ?? '',
        r.useIntent ?? '',
        r.curation ?? '',
        r.comment || '',
        r.profileUsed || '',
        r.eventCount ?? '',
      ]
        .map(csvEscape)
        .join(',')
    );
  });
  const blob = new Blob([`\ufeff${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}_${String(
    d.getHours()
  ).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  a.href = url;
  a.download = `${prefix}_${stamp}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const ROLE_OPTIONS = [
  { id: 'owner', label: 'Owner', hint: 'Turned review on / reviewed songs' },
  { id: 'contributor', label: 'Contributor', hint: 'Suggested or withdrew a song' },
  { id: 'both', label: 'Both', hint: 'Tried both sides' },
];

function ScoreRow({ label, hint, value, onChange, leftLabel, rightLabel }) {
  return (
    <div className="score-field">
      <div className="score-head">
        <span className="score-label">{label}</span>
        <span className="score-hint">{hint}</span>
      </div>
      <div className="score-scale" role="group" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            className={`score-btn ${value === n ? 'is-active' : ''}`}
            aria-pressed={value === n}
            onClick={() => onChange(n)}
          >
            {n}
          </button>
        ))}
      </div>
      {(leftLabel || rightLabel) && (
        <div className="score-ends">
          <span>{leftLabel}</span>
          <span>{rightLabel}</span>
        </div>
      )}
    </div>
  );
}

export function FeedbackModal({ onClose, initialView = 'form' }) {
  const { state, dispatch, currentUser, pushToast } = useStore();
  const [view, setView] = useState(initialView);
  const [role, setRole] = useState('');
  const [ease, setEase] = useState(null);
  const [intent, setIntent] = useState(null);
  const [curation, setCuration] = useState(null);
  const [comment, setComment] = useState('');
  const [tester, setTester] = useState('');
  const [error, setError] = useState('');
  const [lastEntry, setLastEntry] = useState(null);

  const responses = state.feedback || [];

  const submit = (e) => {
    e.preventDefault();
    if (!role || !ease || !intent || !curation) {
      setError('Please answer the starred questions — they’re the ones we compare across testers.');
      return;
    }
    setError('');
    const entry = {
      testerName: tester.trim(),
      roleTested: role,
      ease,
      useIntent: intent,
      curation,
      comment: comment.trim(),
      profileUsed: currentUser.id,
      eventCount: (state.events || []).length,
    };
    dispatch({ type: 'ADD_FEEDBACK', payload: entry });
    setLastEntry({ ...entry, id: 'pending-sync', createdAt: new Date().toISOString() });
    setView('success');
  };

  const resetForm = () => {
    setRole('');
    setEase(null);
    setIntent(null);
    setCuration(null);
    setComment('');
    setTester('');
    setError('');
    setLastEntry(null);
    setView('form');
  };

  const copyText = async () => {
    if (!lastEntry) return;
    const text = `Curator Mode pilot feedback\nRole tested: ${lastEntry.roleTested}\nEase (1-5): ${lastEntry.ease}\nWould use (1-5): ${lastEntry.useIntent}\nCurating vs permission (1-5): ${lastEntry.curation}\nComment: ${lastEntry.comment || '—'}\nTester: ${lastEntry.testerName || 'Anonymous'}`;
    try {
      await navigator.clipboard.writeText(text);
      pushToast({ tone: 'success', title: 'Copied', body: 'Paste it into WhatsApp, email or Moodle.', duration: 2600 });
    } catch {
      pushToast({ tone: 'info', title: 'Copy blocked by browser', body: 'Use “Download CSV” instead.', duration: 3200 });
    }
  };

  if (view === 'success' && lastEntry) {
    return (
      <Modal onClose={onClose} size="sm" labelledBy="feedback-success-title">
        <div className="feedback-success">
          <div className="success-burst">
            <CheckCircle2 size={34} />
          </div>
          <div className="eyebrow">Pilot feedback</div>
          <h2 id="feedback-success-title">Thanks — feedback saved.</h2>
          <p className="success-sub">
            Stored locally in this browser. Download it or copy it to send to the team.
          </p>
          <div className="success-summary">
            <div>
              <span>Role</span>
              <b>{ROLE_OPTIONS.find((r) => r.id === lastEntry.roleTested)?.label}</b>
            </div>
            <div>
              <span>Ease</span>
              <b>{lastEntry.ease}/5</b>
            </div>
            <div>
              <span>Would use</span>
              <b>{lastEntry.useIntent}/5</b>
            </div>
            <div>
              <span>Curating</span>
              <b>{lastEntry.curation}/5</b>
            </div>
          </div>
          <div className="success-actions">
            <button type="button" className="btn btn-primary" onClick={() => downloadCSV([lastEntry], 'curator_mode_my_feedback')}>
              <Download size={16} /> Download my response (CSV)
            </button>
            <button type="button" className="btn btn-soft" onClick={copyText}>
              <Copy size={16} /> Copy as text
            </button>
          </div>
          <div className="success-links">
            <button type="button" className="link-btn" onClick={() => setView('dashboard')}>
              <ClipboardList size={15} /> Responses on this device ({responses.length})
            </button>
            <button type="button" className="link-btn" onClick={resetForm}>
              Submit another response
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  if (view === 'dashboard') {
    return (
      <Modal onClose={onClose} size="lg" labelledBy="feedback-dash-title">
        <ModalHeader
          icon={<ClipboardList size={22} />}
          eyebrow="Pilot dashboard · stored on this device only"
          title="Responses on this device"
          subtitle="On a shared laptop, all responses collect here. Export the CSV to combine data from different devices."
          onClose={onClose}
          id="feedback-dash-title"
        />
        <div className="modal-body">
          {responses.length === 0 ? (
            <div className="song-empty">
              <ClipboardList size={24} />
              <p>No responses on this device yet.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setView('form')}>
                Open the feedback form
              </button>
            </div>
          ) : (
            <div className="response-list">
              {responses
                .slice()
                .reverse()
                .map((r) => (
                  <article className="response-card" key={r.id}>
                    <div className="response-head">
                      <div>
                        <strong>{r.testerName || 'Anonymous tester'}</strong>
                        <span className="response-time">
                          {new Date(r.createdAt).toLocaleString()} · profile: {USER_BY_ID[r.profileUsed]?.name || r.profileUsed}
                        </span>
                      </div>
                      <span className="pill pill-on">{ROLE_OPTIONS.find((o) => o.id === r.roleTested)?.label || r.roleTested}</span>
                    </div>
                    <div className="response-scores">
                      <span>Ease <b>{r.ease}/5</b></span>
                      <span>Would use <b>{r.useIntent}/5</b></span>
                      <span>Curating vs permission <b>{r.curation}/5</b></span>
                    </div>
                    {r.comment && <p className="response-comment">“{r.comment}”</p>}
                  </article>
                ))}
            </div>
          )}
        </div>
        <div className="modal-actions modal-actions-between">
          <div className="action-group">
            <button type="button" className="btn btn-ghost" onClick={() => setView('form')}>
              Back to form
            </button>
            {responses.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-danger-text"
                onClick={() => {
                  if (window.confirm('Clear all pilot responses stored in this browser?')) {
                    dispatch({ type: 'CLEAR_FEEDBACK' });
                    pushToast({ tone: 'info', title: 'Responses cleared', body: 'This browser has no stored pilot responses.', duration: 2800 });
                  }
                }}
              >
                <Trash2 size={15} /> Clear
              </button>
            )}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={responses.length === 0}
            onClick={() => downloadCSV(responses)}
          >
            <Download size={16} /> Export CSV ({responses.length})
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose} size="md" labelledBy="feedback-title" className="feedback-modal">
      <ModalHeader
        icon={<MessageSquareText size={22} />}
        eyebrow="Pilot feedback · 2 minutes"
        title="How did Curator Mode feel?"
        subtitle="You’re testing a concept prototype. Honest scores help more than kind ones."
        onClose={onClose}
        id="feedback-title"
      />
      <form onSubmit={submit}>
        <div className="modal-body feedback-body">
          <fieldset className="feedback-fieldset">
            <legend>
              Which side did you test? <span className="req">*</span>
            </legend>
            <div className="role-options">
              {ROLE_OPTIONS.map((o) => (
                <button
                  type="button"
                  key={o.id}
                  className={`role-option ${role === o.id ? 'is-active' : ''}`}
                  aria-pressed={role === o.id}
                  onClick={() => setRole(o.id)}
                >
                  <strong>{o.label}</strong>
                  <span>{o.hint}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <ScoreRow
            label="How easy was it to do what you came to do? *"
            hint="1 = very hard · 5 = very easy"
            value={ease}
            onChange={setEase}
            leftLabel="Very hard"
            rightLabel="Very easy"
          />
          <ScoreRow
            label="How likely would you be to use this on a shared playlist? *"
            hint="1 = not at all · 5 = very likely"
            value={intent}
            onChange={setIntent}
            leftLabel="Not at all"
            rightLabel="Very likely"
          />
          <ScoreRow
            label="Did reviewing a song feel like curating, or like giving permission? *"
            hint="1 = asking permission · 5 = curating"
            value={curation}
            onChange={setCuration}
            leftLabel="Felt like asking permission"
            rightLabel="Felt like curating"
          />

          <div className="feedback-field">
            <label htmlFor="fb-comment">What confused you, or what would you change?</label>
            <textarea
              id="fb-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="The one thing I’d change is…"
            />
          </div>
          <div className="feedback-field">
            <label htmlFor="fb-name">Your name or initials <span className="optional">(optional)</span></label>
            <input
              id="fb-name"
              type="text"
              value={tester}
              onChange={(e) => setTester(e.target.value)}
              placeholder="e.g. R.K. or leave blank"
              autoComplete="off"
            />
          </div>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <p className="form-note">
            Responses stay in this browser. Use the dashboard to export a CSV, or the success screen to download/copy yours.
          </p>
        </div>
        <div className="modal-actions modal-actions-between">
          <button type="button" className="link-btn" onClick={() => setView('dashboard')}>
            <ClipboardList size={15} /> Responses on this device ({responses.length})
          </button>
          <div className="action-group">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Submit feedback
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
