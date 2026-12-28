import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock3,
  Headphones,
  ListMusic,
  Lock,
  Pause,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Shuffle,
  Square,
  ThumbsUp,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useStore, getAccess, pendingFor } from '../store';
import { COVER_INFO, SONG_BY_ID, USER_BY_ID, fmtDuration, timeAgo } from '../data/seed';
import { Avatar, CoverArt, Equalizer, EmptyState, SongArt, Toggle } from '../components/ui';
import { ReviewOnModal, ReviewOffModal, SongSearchModal } from '../components/Modals';

function normalizeTab(tab, isOwner) {
  if (isOwner) return tab === 'queue' ? 'queue' : 'playlist';
  return tab === 'suggestions' ? 'suggestions' : 'playlist';
}

const STATUS_LABEL = {
  pending: 'In review',
  approved: 'Added',
  declined: 'Not added',
  withdrawn: 'Withdrawn',
};

function StatusIcon({ status }) {
  if (status === 'pending') return <Clock3 size={17} />;
  if (status === 'approved') return <CheckCircle2 size={18} />;
  if (status === 'declined') return <XCircle size={18} />;
  return <XCircle size={18} />;
}

function TrackRow({ track, index, playlist, queueIds, isOwner, currentUserId, isNew }) {
  const { player, playSong, togglePlay } = useStore();
  const song = SONG_BY_ID[track.songId];
  const addedByUser = USER_BY_ID[track.addedBy];
  const isCurrent = player.trackId === song.id && player.context === playlist.title && !player.isPreview;
  const isPlayingThis = isCurrent && player.isPlaying;
  const addedLabel = track.addedBy === currentUserId ? 'You' : addedByUser?.name || 'Owner';

  const onPlay = () => {
    if (isCurrent) togglePlay();
    else playSong(song.id, queueIds, playlist.title);
  };

  return (
    <div
      className={`track-row ${isCurrent ? 'is-current' : ''} ${isNew ? 'is-new' : ''}`}
      onDoubleClick={onPlay}
      role="row"
    >
      <div className="track-index" role="cell">
        {isPlayingThis ? (
          <Equalizer active />
        ) : (
          <>
            <span className="track-num">{index + 1}</span>
            <button type="button" className="track-play-overlay" onClick={onPlay} aria-label={`Play ${song.title}`}>
              <Play size={15} fill="currentColor" />
            </button>
          </>
        )}
      </div>
      <div className="track-main" role="cell">
        <div className="track-art-wrap">
          <SongArt song={song} size={44} />
          <button type="button" className="track-art-play" onClick={onPlay} aria-label={`Play ${song.title}`}>
            {isPlayingThis ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
          </button>
        </div>
        <div className="track-copy">
          <div className="track-title">
            <span>{song.title}</span>
            {song.explicit && <span className="explicit-tag" title="Explicit">E</span>}
            {isNew && <span className="new-tag">Just added</span>}
          </div>
          <div className="track-artist">{song.artist}</div>
        </div>
      </div>
      <div className="track-album" role="cell">
        {song.album}
      </div>
      <div className="track-added" role="cell">
        {track.viaReview && (
          <span className="via-review-chip" title="Approved from the review queue">
            <ShieldCheck size={12} /> via review
          </span>
        )}
        <span className="added-by">
          {addedByUser && <Avatar user={addedByUser} size="xs" />}
          {addedLabel}
        </span>
      </div>
      <div className="track-duration" role="cell">
        {fmtDuration(song.duration)}
      </div>
    </div>
  );
}

export default function PlaylistPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    state,
    dispatch,
    currentUser,
    player,
    playSong,
    togglePlay,
    stopPlayer,
    pushToast,
  } = useStore();

  const playlist = state.playlists.find((p) => p.id === id);
  const access = getAccess(playlist, currentUser.id);
  const isOwner = access === 'owner';
  const owner = playlist ? USER_BY_ID[playlist.ownerId] : null;

  const requestedTab = searchParams.get('tab');
  const [tab, setTab] = useState(() =>
    normalizeTab(requestedTab || state.activeTab?.[id] || 'playlist', isOwner)
  );
  const [showReviewOn, setShowReviewOn] = useState(false);
  const [showReviewOff, setShowReviewOff] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [sortOrder, setSortOrder] = useState('oldest');
  const [selected, setSelected] = useState(() => new Set());
  const [recentIds, setRecentIds] = useState([]);

  const pending = useMemo(() => (playlist ? pendingFor(state, playlist.id) : []), [state, playlist]);
  const mySuggestions = useMemo(() => {
    if (!playlist) return [];
    const order = { pending: 0, approved: 1, declined: 2, withdrawn: 3 };
    return state.suggestions
      .filter((s) => s.playlistId === playlist.id && s.suggestedBy === currentUser.id)
      .sort((a, b) => {
        if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [state.suggestions, playlist, currentUser.id]);

  const sortedPending = useMemo(() => {
    const copy = [...pending];
    copy.sort((a, b) =>
      sortOrder === 'oldest'
        ? new Date(a.createdAt) - new Date(b.createdAt)
        : new Date(b.createdAt) - new Date(a.createdAt)
    );
    return copy;
  }, [pending, sortOrder]);

  useEffect(() => {
    setTab(normalizeTab(requestedTab || state.activeTab?.[id] || 'playlist', isOwner));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, currentUser.id, requestedTab, isOwner]);

  useEffect(() => {
    setSelected(new Set());
    setRecentIds([]);
    setShowAdd(false);
    setShowReviewOn(false);
    setShowReviewOff(false);
  }, [currentUser.id, id]);

  const changeTab = (next) => {
    const normalized = normalizeTab(next, isOwner);
    setTab(normalized);
    dispatch({ type: 'SET_TAB', playlistId: id, tab: normalized });
    if (requestedTab) setSearchParams({}, { replace: true });
  };

  if (!playlist) {
    return (
      <div className="page-wrap">
        <EmptyState
          icon={<ListMusic size={28} />}
          title="Playlist not found"
          body="This playlist may have been removed from the demo. Head back to your library to pick another."
          action={
            <Link to="/" className="btn btn-primary">
              <ArrowLeft size={16} /> Back to library
            </Link>
          }
        />
      </div>
    );
  }

  if (access === 'none') {
    return (
      <div className="page-wrap">
        <div className="no-access">
          <div className="empty-icon">
            <Lock size={26} />
          </div>
          <div className="eyebrow">Private to its collaborators</div>
          <h2>You’re not in “{playlist.title}” yet</h2>
          <p>
            {currentUser.name} isn’t the owner or a collaborator on this playlist. Switch to {owner?.name} to see the owner view.
          </p>
          <div className="no-access-actions">
            <Link to="/" className="btn btn-ghost">
              <ArrowLeft size={16} /> Back to library
            </Link>
            {owner?.demo && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  dispatch({ type: 'SWITCH_USER', userId: owner.id });
                  pushToast({
                    tone: 'info',
                    title: `Viewing as ${owner.name}`,
                    body: `Owner of ${playlist.title}.`,
                    duration: 3000,
                  });
                }}
              >
                <Avatar user={owner} size="xs" /> Continue as {owner.name}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const cover = COVER_INFO[playlist.id] || { a: '#1DB954', b: '#0B3D2E', c: '#B7FF5A', motif: 'sunset' };
  const queueIds = playlist.tracks.map((t) => t.songId);
  const totalSeconds = playlist.tracks.reduce((sum, t) => sum + SONG_BY_ID[t.songId].duration, 0);
  const totalMins = Math.max(1, Math.round(totalSeconds / 60));
  const canDirectAdd = isOwner || !playlist.reviewEnabled;
  const addLabel = canDirectAdd ? 'Add a song' : 'Suggest a song';
  const isThisPlaying =
    player.isPlaying && !player.isPreview && player.context === playlist.title && queueIds.includes(player.trackId);

  const pendingCount = pending.length;
  const myPendingCount = mySuggestions.filter((s) => s.status === 'pending').length;

  const markRecent = (ids) => {
    setRecentIds(ids);
    window.setTimeout(() => {
      setRecentIds((prev) => prev.filter((x) => !ids.includes(x)));
    }, 4200);
  };

  const handlePlay = () => {
    if (!queueIds.length) return;
    if (isThisPlaying) {
      togglePlay();
    } else {
      playSong(queueIds[0], queueIds, playlist.title);
    }
  };

  const handleShuffle = () => {
    if (!queueIds.length) return;
    const shuffled = [...queueIds].sort(() => Math.random() - 0.5);
    playSong(shuffled[0], shuffled, `${playlist.title} · Shuffle`);
  };

  const handleToggle = () => {
    if (!playlist.reviewEnabled) setShowReviewOn(true);
    else setShowReviewOff(true);
  };

  const confirmReviewOn = () => {
    dispatch({ type: 'TOGGLE_REVIEW_ON', playlistId: playlist.id });
    setShowReviewOn(false);
    pushToast({
      tone: 'success',
      title: 'Review additions is on',
      body: `New songs in ${playlist.title} now wait for your approval before they join.`,
      actionLabel: 'View queue',
      duration: 4800,
      onAction: () => changeTab('queue'),
    });
  };

  const chooseReviewOff = (mode) => {
    if (mode === 'keep') {
      setShowReviewOff(false);
      return;
    }
    const count = pendingCount;
    const previousCount = count;
    const actionMode = mode === 'add_all' ? 'add_all' : mode === 'discard_all' ? 'discard_all' : 'off';
    dispatch({ type: 'TOGGLE_REVIEW_OFF', playlistId: playlist.id, mode: actionMode });
    setShowReviewOff(false);
    setSelected(new Set());
    changeTab('playlist');
    if (mode === 'add_all') {
      pushToast({
        tone: 'success',
        title: `Review is off — ${previousCount} ${previousCount === 1 ? 'song' : 'songs'} added`,
        body: `${previousCount === 1 ? 'It joined' : 'They joined'} ${playlist.title}. Contributors were notified.`,
        duration: 4600,
      });
    } else if (mode === 'discard_all') {
      pushToast({
        tone: 'info',
        title: `Review is off — ${previousCount} ${previousCount === 1 ? 'song' : 'songs'} discarded`,
        body: `${previousCount === 1 ? 'It was' : 'They were'} not added. Contributors were told, with no blame.`,
        duration: 4600,
      });
    } else {
      pushToast({
        tone: 'info',
        title: 'Review additions is off',
        body: `New songs from collaborators now join ${playlist.title} straight away.`,
        duration: 4000,
      });
    }
  };

  const decide = (ids, decision) => {
    const cleanIds = ids.filter((sid) => pending.some((p) => p.id === sid));
    if (!cleanIds.length) return;
    const affected = pending.filter((p) => cleanIds.includes(p.id));
    const songTitles = affected.map((a) => SONG_BY_ID[a.songId].title);
    const single = cleanIds.length === 1;
    const label = single ? `“${songTitles[0]}”` : `${cleanIds.length} songs`;
    const names = [...new Set(affected.map((a) => USER_BY_ID[a.suggestedBy]?.name).filter(Boolean))];
    const who = single ? names[0] || 'The contributor' : `${names.length === 1 ? names[0] : 'Contributors'}`;
    const firstSong = SONG_BY_ID[affected[0].songId];

    dispatch({ type: 'DECIDE_SUGGESTIONS', playlistId: playlist.id, ids: cleanIds, decision });
    setSelected((prev) => {
      const next = new Set(prev);
      cleanIds.forEach((sid) => next.delete(sid));
      return next;
    });
    if (decision === 'approved') {
      markRecent(cleanIds);
    } else if (player.isPreview && affected.some((a) => a.songId === player.trackId)) {
      stopPlayer();
    }

    pushToast({
      tone: decision === 'approved' ? 'success' : 'info',
      title: decision === 'approved' ? `Approved ${label}` : `Declined ${label}`,
      body:
        decision === 'approved'
          ? `Added to the end of ${playlist.title}. ${who} will be notified.`
          : `It never enters the playlist. ${who} will see it wasn’t added.`,
      actionLabel: 'Undo',
      actionIcon: 'undo',
      duration: 5000,
      onAction: () => {
        dispatch({ type: 'UNDO_DECISIONS', playlistId: playlist.id, suggestionIds: cleanIds });
        pushToast({
          tone: 'info',
          title: 'Restored to queue',
          body: `${single ? label : 'The songs are'} pending again.`,
          duration: 3000,
        });
      },
    });

    if (player.isPreview && decision === 'approved' && !player.isPlaying) {
      // no-op: preview state handled by the player
    }
    void firstSong;
  };

  const handleBulk = (decision, overrideIds) => {
    const ids = overrideIds || Array.from(selected);
    if (!ids.length) return;
    decide(ids, decision);
  };

  const toggleSelect = (sid) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(sid)) next.delete(sid);
      else next.add(sid);
      return next;
    });
  };

  const allSelected = pending.length > 0 && pending.every((p) => selected.has(p.id));
  const toggleSelectAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(pending.map((p) => p.id)));
  };

  const withdraw = (s) => {
    const song = SONG_BY_ID[s.songId];
    dispatch({ type: 'WITHDRAW_SUGGESTION', suggestionId: s.id });
    pushToast({
      tone: 'info',
      title: 'Suggestion withdrawn',
      body: `“${song.title}” is gone from ${owner.name}’s queue. No notification either way.`,
      duration: 3800,
    });
  };

  const handleAdded = (mode, song) => {
    setShowAdd(false);
    if (mode === 'suggested') {
      changeTab('suggestions');
      pushToast({
        tone: 'success',
        title: 'Suggestion sent',
        body: `${owner.name} will review “${song.title}”. We’ll tell you when it’s decided.`,
        duration: 4400,
      });
    } else {
      if (tab === 'suggestions') changeTab('playlist');
      pushToast({
        tone: 'success',
        title: `Added to ${playlist.title}`,
        body: `“${song.title}” is at the end of the playlist.`,
        duration: 3600,
      });
    }
  };

  const playPreview = (song) => {
    if (player.trackId === song.id && player.isPreview) {
      togglePlay();
    } else {
      playSong(song.id, sortedPending.map((s) => s.songId), 'Suggestion preview', true);
    }
  };

  const reviewDescription = isOwner
    ? playlist.reviewEnabled
      ? 'New songs from collaborators wait for your approval before they join. Pending songs never play.'
      : 'Collaborators can add songs straight to this playlist. Turn review on if you want to approve songs before they join.'
    : playlist.reviewEnabled
    ? `${owner.name} reviews new songs here. Suggest a song and it waits in your suggestions until ${owner.name} decides.`
    : `${owner.name} hasn’t turned on review, so new songs join the playlist straight away.`;

  return (
    <div className="playlist-page">
      <section
        className="pl-hero"
        style={{ '--hero-a': cover.a, '--hero-b': cover.b, '--hero-c': cover.c }}
      >
        <div className="pl-hero-art">
          <CoverArt playlist={playlist} size="100%" />
        </div>
        <div className="pl-hero-info">
          <div className="pl-type">
            Playlist <span className="dot">·</span>{' '}
            {playlist.reviewEnabled ? 'Review additions on' : 'Open collaboration'}
          </div>
          <h1>{playlist.title}</h1>
          <p className="pl-desc">{playlist.description}</p>
          <div className="pl-meta">
            <Avatar user={owner} size="xs" />
            <strong>{owner.name}</strong>
            <span className="dot">·</span>
            <span>{playlist.collaboratorCount} collaborators</span>
            <span className="dot">·</span>
            <span>
              {playlist.tracks.length} songs, about {totalMins} min
            </span>
          </div>
          <div className="pl-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg pl-play-btn"
              onClick={handlePlay}
              disabled={!queueIds.length}
            >
              {isThisPlaying ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
              {isThisPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-icon-lg"
              onClick={handleShuffle}
              disabled={!queueIds.length}
              aria-label="Shuffle play"
              title="Shuffle play"
            >
              <Shuffle size={18} />
            </button>
            <button type="button" className="btn btn-soft btn-lg" onClick={() => setShowAdd(true)}>
              {canDirectAdd ? <Plus size={18} /> : <Send size={17} />}
              {addLabel}
            </button>
            <span className="pl-role-chip">
              {isOwner ? (
                <>
                  <ShieldCheck size={15} /> You own this playlist
                </>
              ) : (
                <>
                  <Users size={15} /> You’re a collaborator
                </>
              )}
            </span>
          </div>
        </div>
      </section>

      <div className="pl-body">
        <section className={`review-banner ${playlist.reviewEnabled ? 'is-on' : ''}`} aria-label="Review additions setting">
          <div className="review-banner-icon">
            {playlist.reviewEnabled ? <ShieldCheck size={24} /> : <Users size={24} />}
          </div>
          <div className="review-banner-copy">
            <div className="review-banner-title">
              <h2>Review additions</h2>
              <span className={`pill ${playlist.reviewEnabled ? 'pill-on' : 'pill-off'}`}>
                {playlist.reviewEnabled ? 'ON' : 'OFF'}
              </span>
              <span className="pill pill-ghost">
                {isOwner ? 'Owner only' : `Set by ${owner.name}`}
              </span>
            </div>
            <p>{reviewDescription}</p>
          </div>
          <div className="review-banner-side">
            {isOwner && playlist.reviewEnabled && pendingCount > 0 && (
              <button type="button" className="queue-cta" onClick={() => changeTab('queue')}>
                <span className="queue-cta-badge">{pendingCount}</span>
                <span>Review queue</span>
                <ArrowRight size={16} />
              </button>
            )}
            {isOwner ? (
              <div className="review-toggle-wrap">
                <span className="review-toggle-label">{playlist.reviewEnabled ? 'On' : 'Off'}</span>
                <Toggle
                  checked={playlist.reviewEnabled}
                  onChange={handleToggle}
                  label={`Review additions for ${playlist.title}`}
                />
              </div>
            ) : (
              <span className={`lock-chip ${playlist.reviewEnabled ? 'is-on' : ''}`}>
                {playlist.reviewEnabled ? <Lock size={14} /> : <Users size={14} />}
                {playlist.reviewEnabled ? 'Waiting for approval' : 'Direct adds allowed'}
              </span>
            )}
          </div>
        </section>

        <div className="pl-tabs" role="tablist" aria-label="Playlist views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'playlist'}
            className={`pl-tab ${tab === 'playlist' ? 'is-active' : ''}`}
            onClick={() => changeTab('playlist')}
          >
            Playlist <span className="tab-count">{playlist.tracks.length}</span>
          </button>
          {isOwner ? (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'queue'}
              className={`pl-tab ${tab === 'queue' ? 'is-active' : ''}`}
              onClick={() => changeTab('queue')}
            >
              Review queue <span className={`tab-count ${pendingCount > 0 ? 'is-alert' : ''}`}>{pendingCount}</span>
            </button>
          ) : (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'suggestions'}
              className={`pl-tab ${tab === 'suggestions' ? 'is-active' : ''}`}
              onClick={() => changeTab('suggestions')}
            >
              Your suggestions <span className={`tab-count ${myPendingCount > 0 ? 'is-blue' : ''}`}>{mySuggestions.length}</span>
            </button>
          )}
          <span className="pl-tab-note">
            {tab === 'playlist'
              ? playlist.reviewEnabled
                ? 'Pending songs never play until approved'
                : 'Open collaboration · songs join instantly'
              : isOwner
              ? 'Only you can approve or decline'
              : `Only you and ${owner.name} can see your suggestions`}
          </span>
        </div>

        {tab === 'playlist' && (
          <section className="track-section" aria-label="Playlist tracks">
            {playlist.tracks.length === 0 ? (
              <EmptyState
                icon={<ListMusic size={28} />}
                title="No songs in here yet"
                body={
                  playlist.reviewEnabled
                    ? 'Add the first song or invite a collaborator to suggest one. Approved songs will appear here.'
                    : 'Add the first song. Collaborators can add tracks straight away while review is off.'
                }
                action={
                  <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
                    {canDirectAdd ? <Plus size={17} /> : <Send size={16} />} {addLabel}
                  </button>
                }
              />
            ) : (
              <div className="track-table" role="table" aria-label={`${playlist.title} tracks`}>
                <div className="track-head" role="row">
                  <span role="columnheader">#</span>
                  <span role="columnheader">Title</span>
                  <span role="columnheader">Album</span>
                  <span role="columnheader">Added by</span>
                  <span role="columnheader" className="track-duration">
                    <Clock3 size={15} aria-label="Duration" />
                  </span>
                </div>
                <div className="track-body" role="rowgroup">
                  {playlist.tracks.map((t, i) => (
                    <TrackRow
                      key={`${t.songId}-${t.addedAt}-${i}`}
                      track={t}
                      index={i}
                      playlist={playlist}
                      queueIds={queueIds}
                      isOwner={isOwner}
                      currentUserId={currentUser.id}
                      isNew={Boolean(t.suggestionId && recentIds.includes(t.suggestionId))}
                    />
                  ))}
                </div>
                <div className="track-foot-note">
                  <ShieldCheck size={14} />
                  {playlist.reviewEnabled
                    ? 'Tracks marked “via review” were approved by the owner before joining.'
                    : 'Collaborators can add songs directly while review additions is off.'}
                </div>
              </div>
            )}
          </section>
        )}

        {tab === 'queue' && isOwner && (
          <section className="queue-section" aria-label="Review queue">
            {pendingCount === 0 ? (
              <EmptyState
                icon={<CheckCircle2 size={30} />}
                title="Queue cleared"
                body={
                  playlist.reviewEnabled
                    ? `${playlist.title} is back to its usual self. New collaborator suggestions will land here while review is on.`
                    : `Nothing is waiting. Turn review additions on to start approving new songs before they join ${playlist.title}.`
                }
                action={
                  <div className="empty-actions">
                    <button type="button" className="btn btn-ghost" onClick={() => changeTab('playlist')}>
                      Back to playlist
                    </button>
                    {playlist.reviewEnabled ? (
                      <button type="button" className="btn btn-soft" onClick={() => setShowReviewOff(true)}>
                        Turn off review
                      </button>
                    ) : (
                      <button type="button" className="btn btn-primary" onClick={() => setShowReviewOn(true)}>
                        <ShieldCheck size={16} /> Turn on review
                      </button>
                    )}
                  </div>
                }
              />
            ) : (
              <>
                <div className="queue-top">
                  <div>
                    <div className="eyebrow eyebrow-green">Only you can approve</div>
                    <h2>Waiting for you</h2>
                    <p>
                      {pendingCount} {pendingCount === 1 ? 'song' : 'songs'} · oldest {timeAgo(pending[0].createdAt)} · Pending
                      songs never enter the playlist or play until you approve them.
                    </p>
                  </div>
                  <div className="segmented" role="group" aria-label="Sort suggestions">
                    <button
                      type="button"
                      className={sortOrder === 'oldest' ? 'is-active' : ''}
                      onClick={() => setSortOrder('oldest')}
                    >
                      Oldest first
                    </button>
                    <button
                      type="button"
                      className={sortOrder === 'newest' ? 'is-active' : ''}
                      onClick={() => setSortOrder('newest')}
                    >
                      Newest first
                    </button>
                  </div>
                </div>

                <div className="bulk-bar">
                  <button type="button" className="bulk-select" onClick={toggleSelectAll} aria-pressed={allSelected}>
                    <span className={`checkbox ${allSelected ? 'is-checked' : ''}`}>
                      {allSelected && <Check size={14} />}
                    </span>
                    {allSelected ? 'Clear selection' : `Select all (${pendingCount})`}
                  </button>
                  {selected.size > 0 ? (
                    <div className="bulk-actions">
                      <span className="bulk-count">{selected.size} selected</span>
                      <button
                        type="button"
                        className="btn btn-approve btn-sm"
                        onClick={() => handleBulk('approved')}
                      >
                        <Check size={16} /> Approve selected
                      </button>
                      <button
                        type="button"
                        className="btn btn-decline btn-sm"
                        onClick={() => handleBulk('declined')}
                      >
                        <X size={16} /> Decline selected
                      </button>
                      <button type="button" className="link-btn" onClick={() => setSelected(new Set())}>
                        Clear
                      </button>
                    </div>
                  ) : (
                    pendingCount > 1 && (
                      <button
                        type="button"
                        className="link-btn bulk-all-btn"
                        onClick={() => handleBulk('approved', pending.map((p) => p.id))}
                      >
                        <CheckCheck size={16} /> Approve all {pendingCount}
                      </button>
                    )
                  )}
                </div>

                <div className="queue-list">
                  {sortedPending.map((s) => {
                    const song = SONG_BY_ID[s.songId];
                    const user = USER_BY_ID[s.suggestedBy];
                    const isChecked = selected.has(s.id);
                    const isPreviewing = player.trackId === song.id && player.isPreview;
                    const isPreviewPlaying = isPreviewing && player.isPlaying;
                    return (
                      <article
                        key={s.id}
                        className={`queue-card ${recentIds.includes(s.id) ? 'is-recent' : ''} ${isChecked ? 'is-selected' : ''}`}
                      >
                        <button
                          type="button"
                          className="queue-check"
                          onClick={() => toggleSelect(s.id)}
                          aria-label={`${isChecked ? 'Deselect' : 'Select'} ${song.title}`}
                          aria-pressed={isChecked}
                        >
                          <span className={`checkbox ${isChecked ? 'is-checked' : ''}`}>
                            {isChecked && <Check size={14} />}
                          </span>
                        </button>
                        <SongArt song={song} size={76} />
                        <div className="queue-main">
                          <div className="queue-title-line">
                            <h3>{song.title}</h3>
                            {song.explicit && <span className="explicit-tag" title="Explicit">E</span>}
                            {song.duration >= 300 && (
                              <span className="long-tag">Long track · {fmtDuration(song.duration)}</span>
                            )}
                          </div>
                          <p className="queue-sub">
                            {song.artist} <span className="dot">·</span> {song.album}
                          </p>
                          <div className="queue-meta">
                            <Avatar user={user} size="xs" />
                            <span>
                              Suggested by <b>{user?.name}</b>
                            </span>
                            <span className="dot">·</span>
                            <span>{timeAgo(s.createdAt)}</span>
                          </div>
                        </div>
                        <div className="queue-side">
                          <button
                            type="button"
                            className={`btn-preview ${isPreviewing ? 'is-playing' : ''}`}
                            onClick={() => playPreview(song)}
                            aria-label={`${isPreviewPlaying ? 'Pause' : 'Preview'} ${song.title}`}
                          >
                            {isPreviewPlaying ? <Pause size={15} fill="currentColor" /> : <Headphones size={15} />}
                            {isPreviewPlaying ? 'Pause' : 'Preview'}
                          </button>
                          <div className="queue-actions">
                            <button
                              type="button"
                              className="btn btn-approve"
                              onClick={() => decide([s.id], 'approved')}
                            >
                              <Check size={17} /> Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-decline"
                              onClick={() => decide([s.id], 'declined')}
                            >
                              <X size={17} /> Decline
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <p className="queue-foot-note">
                  <Lock size={14} /> Pending suggestions are visible only to you. Contributors see just their own status.
                </p>
              </>
            )}
          </section>
        )}

        {tab === 'suggestions' && !isOwner && (
          <section className="suggestions-section" aria-label="Your suggestions">
            {mySuggestions.length === 0 ? (
              <EmptyState
                icon={<Send size={27} />}
                title="No suggestions yet"
                body={
                  playlist.reviewEnabled
                    ? `Send a song for ${owner.name} to review. It waits here — it won’t join or play until ${owner.name} decides.`
                    : `Add a song to ${playlist.title}. It joins the playlist right away while review additions is off.`
                }
                action={
                  <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
                    {canDirectAdd ? <Plus size={17} /> : <Send size={16} />} {addLabel}
                  </button>
                }
              />
            ) : (
              <>
                <div className="queue-top">
                  <div>
                    <div className="eyebrow eyebrow-blue">Your suggestions</div>
                    <h2>{myPendingCount > 0 ? `${myPendingCount} waiting for ${owner.name}` : 'Nothing waiting right now'}</h2>
                    <p>
                      {playlist.reviewEnabled
                        ? `When you suggest a song, ${owner.name} decides before it joins. You’ll get a clear status either way — never a silent rejection.`
                        : `${owner.name} has opened direct additions. New songs join ${playlist.title} straight away.`}
                    </p>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
                    {canDirectAdd ? <Plus size={17} /> : <Send size={16} />} {addLabel}
                  </button>
                </div>

                <div className="suggestion-list">
                  {mySuggestions.map((s) => {
                    const song = SONG_BY_ID[s.songId];
                    const decided =
                      s.decidedAt && (s.status === 'approved' || s.status === 'declined') ? timeAgo(s.decidedAt) : null;
                    const withdrawnAt = s.status === 'withdrawn' && s.decidedAt ? timeAgo(s.decidedAt) : null;
                    return (
                      <article key={s.id} className={`suggestion-card status-${s.status}`}>
                        <SongArt song={song} size={68} />
                        <div className="suggestion-main">
                          <div className="suggestion-title-line">
                            <h3>{song.title}</h3>
                            {song.explicit && <span className="explicit-tag" title="Explicit">E</span>}
                            <span className="suggestion-artist">
                              {song.artist} <span className="dot">·</span> {song.album}
                            </span>
                          </div>
                          <div className="suggestion-sent">
                            Sent {timeAgo(s.createdAt)}
                            {decided && (
                              <>
                                {' '}
                                <span className="dot">·</span> decided {decided}
                              </>
                            )}
                            {withdrawnAt && (
                              <>
                                {' '}
                                <span className="dot">·</span> withdrawn {withdrawnAt}
                              </>
                            )}
                          </div>
                          {s.status === 'pending' && (
                            <div className="suggestion-note">
                              <span className="note-icon note-sent">
                                <Clock3 size={15} />
                              </span>
                              <span>
                                <b>Your suggestion is in.</b> {owner.name} will review “{song.title}”. You can withdraw it until
                                then.
                              </span>
                            </div>
                          )}
                          {s.status === 'approved' && (
                            <div className="suggestion-note note-approved">
                              <span className="note-icon note-approved">
                                <CheckCircle2 size={16} />
                              </span>
                              <span>
                                <b>Added to {playlist.title}.</b> “{song.title}” is now in the playlist. Nice one.
                              </span>
                              <button
                                type="button"
                                className="mini-play-btn"
                                onClick={() => playSong(song.id, queueIds, playlist.title)}
                              >
                                <Play size={13} fill="currentColor" /> Play
                              </button>
                            </div>
                          )}
                          {s.status === 'declined' && (
                            <div className="suggestion-note note-declined">
                              <span className="note-icon note-declined">
                                <XCircle size={16} />
                              </span>
                              <span>
                                <b>Not added this time.</b> {owner.name} didn’t add “{song.title}” to {playlist.title}. You can
                                suggest another.
                              </span>
                            </div>
                          )}
                          {s.status === 'withdrawn' && (
                            <div className="suggestion-note note-withdrawn">
                              <span className="note-icon note-neutral">
                                <XCircle size={16} />
                              </span>
                              <span>
                                <b>Withdrawn.</b> You took this suggestion back before {owner.name} decided.
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="suggestion-side">
                          <span className={`status-chip status-${s.status}`}>
                            <StatusIcon status={s.status} /> {STATUS_LABEL[s.status]}
                          </span>
                          {s.status === 'pending' && (
                            <button
                              type="button"
                              className="btn btn-decline-ghost btn-sm"
                              onClick={() => withdraw(s)}
                            >
                              Withdraw
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
                <p className="queue-foot-note">
                  <Lock size={14} /> Only you and {owner.name} can see your suggestions. Other collaborators can’t.
                </p>
              </>
            )}
          </section>
        )}

        <div className="pl-bottom-links">
          <Link to="/" className="link-btn">
            <ArrowLeft size={15} /> Back to your library
          </Link>
          <span className="pl-bottom-note">
            <ThumbsUp size={14} /> Review is on only for {playlist.title} — other playlists stay unchanged.
          </span>
        </div>
      </div>

      {showReviewOn && (
        <ReviewOnModal playlist={playlist} onConfirm={confirmReviewOn} onClose={() => setShowReviewOn(false)} />
      )}
      {showReviewOff && (
        <ReviewOffModal
          playlist={playlist}
          pendingCount={pendingCount}
          onChoose={chooseReviewOff}
          onClose={() => setShowReviewOff(false)}
        />
      )}
      {showAdd && (
        <SongSearchModal playlist={playlist} onClose={() => setShowAdd(false)} onAdded={handleAdded} />
      )}
    </div>
  );
}
