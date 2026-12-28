import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { createInitialState, SONG_BY_ID, USER_BY_ID, uid } from './data/seed';

const STORAGE_KEY = 'curator-mode-state-v1';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.playlists)) return createInitialState();
    return parsed;
  } catch {
    return createInitialState();
  }
}

function logEvent(state, name, meta = {}) {
  const events = [
    ...(state.events || []),
    { id: uid('ev'), ts: new Date().toISOString(), userId: state.currentUserId, name, meta },
  ].slice(-600);
  return events;
}

export function pendingFor(state, playlistId) {
  return state.suggestions
    .filter((s) => s.playlistId === playlistId && s.status === 'pending')
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

/** Keep one unread digest per owner+playlist, or remove it if the queue is empty. */
function syncDigest(notifications, state) {
  let next = [...notifications];
  const owned = state.playlists.filter((p) => p.ownerId === state.currentUserId || true);
  owned.forEach((p) => {
    const pending = state.suggestions.filter((s) => s.playlistId === p.id && s.status === 'pending');
    const idx = next.findIndex(
      (n) => n.type === 'digest' && n.playlistId === p.id && n.userId === p.ownerId && !n.read
    );
    if (pending.length === 0) {
      if (idx >= 0) next = next.filter((_, i) => i !== idx);
    } else if (idx >= 0) {
      next[idx] = {
        ...next[idx],
        title: `${pending.length} ${pending.length === 1 ? 'song is' : 'songs are'} waiting in ${p.title}`,
        body: p.id === 'family-party' ? 'Clear the queue before the weekend.' : 'Review before it plays.',
      };
    } else if (p.reviewEnabled) {
      next.unshift({
        id: uid('ntf'),
        userId: p.ownerId,
        type: 'digest',
        playlistId: p.id,
        title: `${pending.length} ${pending.length === 1 ? 'song is' : 'songs are'} waiting in ${p.title}`,
        body: 'Review before it plays.',
        createdAt: new Date().toISOString(),
        read: false,
      });
    }
  });
  return next;
}

function reducer(state, action) {
  switch (action.type) {
    case 'SWITCH_USER': {
      return { ...state, currentUserId: action.userId, events: logEvent(state, 'profile_switched', { to: action.userId }) };
    }
    case 'SET_TAB': {
      return { ...state, activeTab: { ...state.activeTab, [action.playlistId]: action.tab } };
    }
    case 'TOGGLE_REVIEW_ON': {
      const { playlistId } = action;
      const playlist = state.playlists.find((p) => p.id === playlistId);
      if (!playlist || playlist.ownerId !== state.currentUserId) return state;
      const next = {
        ...state,
        playlists: state.playlists.map((p) => (p.id === playlistId ? { ...p, reviewEnabled: true } : p)),
      };
      next.events = logEvent(state, 'review_enabled', { playlistId });
      return next;
    }
    case 'TOGGLE_REVIEW_OFF': {
      const { playlistId, mode } = action; // mode: 'add_all' | 'discard_all' | 'keep'
      const playlist = state.playlists.find((p) => p.id === playlistId);
      if (!playlist || playlist.ownerId !== state.currentUserId) return state;
      const pending = state.suggestions
        .filter((s) => s.playlistId === playlistId && s.status === 'pending')
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      const owner = USER_BY_ID[state.currentUserId];
      const nowIso = new Date().toISOString();
      let playlists = state.playlists.map((p) => (p.id === playlistId ? { ...p, reviewEnabled: false } : p));
      let suggestions = state.suggestions;
      const newNotifications = [];
      let eventsName = 'review_disabled';

      if (pending.length > 0 && (mode === 'add_all' || mode === 'discard_all')) {
        const ids = new Set(pending.map((s) => s.id));
        const approve = mode === 'add_all';
        if (approve) {
          const additions = pending.map((s) => ({
            songId: s.songId,
            addedBy: s.suggestedBy,
            addedAt: nowIso,
            viaReview: true,
            suggestionId: s.id,
          }));
          playlists = playlists.map((p) => (p.id === playlistId ? { ...p, tracks: [...p.tracks, ...additions] } : p));
        }
        pending.forEach((s) => {
          const song = SONG_BY_ID[s.songId];
          newNotifications.push({
            id: uid('ntf'),
            userId: s.suggestedBy,
            type: approve ? 'decision_approved' : 'decision_declined',
            playlistId,
            suggestionId: s.id,
            title: approve ? `Added to ${playlist.title}` : 'Not added this time',
            body: approve
              ? `“${song.title}” is now in the playlist. Nice one.`
              : `${owner.name} reviewed “${song.title}” and didn’t add it to ${playlist.title}. You can suggest another.`,
            createdAt: nowIso,
            read: false,
          });
        });
        suggestions = state.suggestions.map((s) =>
          ids.has(s.id) ? { ...s, status: approve ? 'approved' : 'declined', decidedBy: state.currentUserId, decidedAt: nowIso } : s
        );
        eventsName = approve ? 'review_disabled_add_all' : 'review_disabled_discard_all';
      }

      let next = {
        ...state,
        playlists,
        suggestions,
        notifications: [...newNotifications, ...state.notifications],
      };
      next.notifications = syncDigest(next.notifications, next);
      next.events = logEvent(state, eventsName, { playlistId, count: pending.length, mode });
      return next;
    }
    case 'ADD_SUGGESTION': {
      const { playlistId, songId } = action;
      const playlist = state.playlists.find((p) => p.id === playlistId);
      const user = USER_BY_ID[state.currentUserId];
      if (!playlist || !SONG_BY_ID[songId]) return state;
      const isOwner = playlist.ownerId === user.id;
      const nowIso = new Date().toISOString();

      // Duplicate guard: never allow a song already in the playlist or already pending.
      const alreadyIn = playlist.tracks.some((t) => t.songId === songId);
      const alreadyPending = state.suggestions.some(
        (s) => s.playlistId === playlistId && s.songId === songId && s.status === 'pending'
      );
      if (alreadyIn || alreadyPending) return state;

      const reviewOn = playlist.reviewEnabled && !isOwner;
      if (!reviewOn) {
        const newTrack = {
          songId,
          addedBy: user.id,
          addedAt: nowIso,
          viaReview: false,
        };
        const playlists = state.playlists.map((p) =>
          p.id === playlistId ? { ...p, tracks: [...p.tracks, newTrack] } : p
        );
        const next = {
          ...state,
          playlists,
          events: logEvent(state, isOwner ? 'track_added_by_owner' : 'track_added_open', { playlistId, songId }),
        };
        return next;
      }

      // Review queue path
      const pending = pendingFor(state, playlistId);
      if (pending.length >= 100) return state;
      const today = new Date();
      const mineToday = state.suggestions.filter(
        (s) => s.suggestedBy === user.id && new Date(s.createdAt).toDateString() === today.toDateString()
      );
      if (mineToday.length >= 20) return state;

      const suggestionId = uid('sug');
      const suggestion = {
        id: suggestionId,
        playlistId,
        songId,
        suggestedBy: user.id,
        createdAt: nowIso,
        status: 'pending',
        decidedBy: null,
        decidedAt: null,
      };
      const owner = USER_BY_ID[playlist.ownerId];
      const song = SONG_BY_ID[songId];
      const sentNote = {
        id: uid('ntf'),
        userId: user.id,
        type: 'suggestion_sent',
        playlistId,
        suggestionId,
        title: 'Your suggestion is in',
        body: `${owner.name} will review “${song.title}”. We’ll tell you when it’s decided.`,
        createdAt: nowIso,
        read: false,
      };
      let next = {
        ...state,
        suggestions: [...state.suggestions, suggestion],
        notifications: [sentNote, ...state.notifications],
      };
      next.notifications = syncDigest(next.notifications, next);
      next.events = logEvent(state, 'suggestion_created', { playlistId, songId, suggestionId });
      return next;
    }
    case 'WITHDRAW_SUGGESTION': {
      const { suggestionId } = action;
      const sug = state.suggestions.find((s) => s.id === suggestionId);
      if (!sug || sug.status !== 'pending' || sug.suggestedBy !== state.currentUserId) return state;
      let next = {
        ...state,
        suggestions: state.suggestions.map((s) =>
          s.id === suggestionId ? { ...s, status: 'withdrawn', decidedAt: new Date().toISOString() } : s
        ),
        notifications: state.notifications.filter(
          (n) => !(n.type === 'suggestion_sent' && n.suggestionId === suggestionId)
        ),
      };
      next.notifications = syncDigest(next.notifications, next);
      next.events = logEvent(state, 'suggestion_withdrawn', { suggestionId, playlistId: sug.playlistId });
      return next;
    }
    case 'DECIDE_SUGGESTIONS': {
      const { ids, decision } = action; // decision: 'approved' | 'declined'
      const playlistId = action.playlistId;
      const playlist = state.playlists.find((p) => p.id === playlistId);
      if (!playlist || playlist.ownerId !== state.currentUserId) return state;
      const idSet = new Set(ids);
      const pending = state.suggestions
        .filter((s) => idSet.has(s.id) && s.playlistId === playlistId && s.status === 'pending')
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      if (pending.length === 0) return state;
      const owner = USER_BY_ID[state.currentUserId];
      const nowIso = new Date().toISOString();
      const approve = decision === 'approved';
      let playlists = state.playlists;
      if (approve) {
        const additions = pending.map((s) => ({
          songId: s.songId,
          addedBy: s.suggestedBy,
          addedAt: nowIso,
          viaReview: true,
          suggestionId: s.id,
        }));
        playlists = state.playlists.map((p) => (p.id === playlistId ? { ...p, tracks: [...p.tracks, ...additions] } : p));
      }
      const newNotifications = pending.map((s) => {
        const song = SONG_BY_ID[s.songId];
        return {
          id: uid('ntf'),
          userId: s.suggestedBy,
          type: approve ? 'decision_approved' : 'decision_declined',
          playlistId,
          suggestionId: s.id,
          title: approve ? `Added to ${playlist.title}` : 'Not added this time',
          body: approve
            ? `“${song.title}” is now in the playlist. Nice one.`
            : `${owner.name} didn’t add “${song.title}” to ${playlist.title}. You can suggest another.`,
          createdAt: nowIso,
          read: false,
        };
      });
      const suggestions = state.suggestions.map((s) =>
        idSet.has(s.id) && s.status === 'pending'
          ? { ...s, status: decision, decidedBy: state.currentUserId, decidedAt: nowIso }
          : s
      );
      let next = {
        ...state,
        playlists,
        suggestions,
        notifications: [...newNotifications, ...state.notifications],
      };
      next.notifications = syncDigest(next.notifications, next);
      next.events = logEvent(state, approve ? 'suggestion_approved' : 'suggestion_declined', {
        playlistId,
        suggestionIds: ids,
        count: ids.length,
      });
      return next;
    }
    case 'UNDO_DECISIONS': {
      const { playlistId, suggestionIds, removedNotificationIds } = action;
      const idSet = new Set(suggestionIds);
      const noteSet = new Set(removedNotificationIds || []);
      let next = {
        ...state,
        suggestions: state.suggestions.map((s) =>
          idSet.has(s.id) ? { ...s, status: 'pending', decidedBy: null, decidedAt: null } : s
        ),
        playlists: state.playlists.map((p) =>
          p.id === playlistId
            ? { ...p, tracks: p.tracks.filter((t) => !(t.viaReview && idSet.has(t.suggestionId))) }
            : p
        ),
        notifications: state.notifications.filter((n) => !noteSet.has(n.id)),
      };
      next.notifications = syncDigest(next.notifications, next);
      next.events = logEvent(state, 'decision_undone', { playlistId, suggestionIds });
      return next;
    }
    case 'MARK_NOTIFICATIONS_READ': {
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.userId === state.currentUserId ? { ...n, read: true } : n
        ),
      };
    }
    case 'MARK_NOTIFICATION_READ': {
      return {
        ...state,
        notifications: state.notifications.map((n) => (n.id === action.id ? { ...n, read: true } : n)),
      };
    }
    case 'ADD_FEEDBACK': {
      const entry = { ...action.payload, id: uid('fb'), createdAt: new Date().toISOString() };
      return { ...state, feedback: [...(state.feedback || []), entry] };
    }
    case 'CLEAR_FEEDBACK': {
      return { ...state, feedback: [] };
    }
    case 'RESET_DEMO': {
      // Keep pilot feedback collected on this device; reset only the demo state.
      return { ...createInitialState(), feedback: state.feedback || [] };
    }
    default:
      return state;
  }
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const [toasts, setToasts] = useState([]);
  const [player, setPlayer] = useState({ trackId: null, queue: [], index: 0, isPlaying: false, isPreview: false, context: '' });
  const audioRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  // Persist state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage may be unavailable in private mode; the app still works in memory
    }
  }, [state]);

  // Toasts
  const pushToast = (toast) => {
    const id = uid('toast');
    setToasts((t) => [...t, { id, ...toast }].slice(-3));
    return id;
  };
  const dismissToast = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  // Audio element lifecycle
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audioRef.current = audio;
    const onTime = () => setProgress(audio.currentTime || 0);
    const onMeta = () => setDuration(audio.duration || 0);
    const onEnded = () => {
      setPlayer((p) => {
        if (!p.trackId) return p;
        const nextIdx = p.index + 1;
        if (nextIdx < p.queue.length) {
          return { ...p, index: nextIdx, trackId: p.queue[nextIdx] };
        }
        return { ...p, isPlaying: false };
      });
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  // React to player.trackId changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!player.trackId) {
      audio.pause();
      audio.removeAttribute('src');
      setProgress(0);
      setDuration(0);
      return;
    }
    const song = SONG_BY_ID[player.trackId];
    if (!song) return;
    const wanted = `/audio/${song.audio}.mp3`;
    if (!audio.src.endsWith(wanted)) {
      audio.src = wanted;
      audio.load();
    }
    if (player.isPlaying) {
      audio.play().catch(() => {
        setPlayer((p) => ({ ...p, isPlaying: false }));
      });
    } else {
      audio.pause();
    }
  }, [player.trackId, player.isPlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  const playSong = (trackId, queue, contextLabel = 'Playlist', isPreview = false) => {
    const song = SONG_BY_ID[trackId];
    if (!song) return;
    setPlayer((p) => {
      const q = queue && queue.length ? queue : [trackId];
      const idx = Math.max(0, q.indexOf(trackId));
      if (p.trackId === trackId) {
        return { ...p, queue: q, index: idx, isPlaying: !p.isPlaying, isPreview, context: contextLabel };
      }
      return { trackId, queue: q, index: idx, isPlaying: true, isPreview, context: contextLabel };
    });
  };

  const togglePlay = () => {
    setPlayer((p) => (p.trackId ? { ...p, isPlaying: !p.isPlaying } : p));
  };

  const nextTrack = () => {
    setPlayer((p) => {
      if (!p.trackId || p.index + 1 >= p.queue.length) return p;
      const idx = p.index + 1;
      return { ...p, index: idx, trackId: p.queue[idx], isPlaying: true };
    });
  };

  const prevTrack = () => {
    setPlayer((p) => {
      if (!p.trackId) return p;
      if (audioRef.current && audioRef.current.currentTime > 3) {
        audioRef.current.currentTime = 0;
        return p;
      }
      if (p.index <= 0) return p;
      const idx = p.index - 1;
      return { ...p, index: idx, trackId: p.queue[idx], isPlaying: true };
    });
  };

  const seek = (fraction) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    audio.currentTime = Math.max(0, Math.min(1, fraction)) * audio.duration;
    setProgress(audio.currentTime);
  };

  const stopPlayer = () => {
    setPlayer({ trackId: null, queue: [], index: 0, isPlaying: false, isPreview: false, context: '' });
  };

  const currentUser = USER_BY_ID[state.currentUserId];
  const currentUserNotifications = useMemo(
    () =>
      state.notifications
        .filter((n) => n.userId === state.currentUserId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [state.notifications, state.currentUserId]
  );
  const unreadCount = currentUserNotifications.filter((n) => !n.read).length;

  const value = {
    state,
    dispatch,
    currentUser,
    notifications: currentUserNotifications,
    unreadCount,
    toasts,
    pushToast,
    dismissToast,
    player,
    progress,
    duration,
    playSong,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    stopPlayer,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function getAccess(playlist, userId) {
  if (!playlist) return 'none';
  if (playlist.ownerId === userId) return 'owner';
  if (playlist.collaboratorIds.includes(userId)) return 'contributor';
  return 'none';
}
