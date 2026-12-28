import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  Clock3,
  HelpCircle,
  ListMusic,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useStore, getAccess } from '../store';
import { USERS, timeAgo } from '../data/seed';
import { Avatar } from './ui';

function NotificationIcon({ type }) {
  if (type === 'digest') return <span className="note-icon note-digest"><ListMusic size={17} /></span>;
  if (type === 'decision_approved') return <span className="note-icon note-approved"><CheckCircle2 size={17} /></span>;
  if (type === 'decision_declined') return <span className="note-icon note-declined"><XCircle size={17} /></span>;
  return <span className="note-icon note-sent"><Clock3 size={17} /></span>;
}

export default function TopBar({ onOpenGuide, onOpenFeedback }) {
  const { state, dispatch, currentUser, notifications, unreadCount, pushToast } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [openMenu, setOpenMenu] = useState(null);
  const wrapRef = useRef(null);

  const playlistMatch = location.pathname.match(/^\/playlist\/([^/]+)/);
  const activePlaylist = playlistMatch ? state.playlists.find((p) => p.id === playlistMatch[1]) : null;

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpenMenu(null);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    setOpenMenu(null);
  }, [location.pathname]);

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };

  const handleNotificationClick = (n) => {
    if (!n.read) dispatch({ type: 'MARK_NOTIFICATION_READ', id: n.id });
    setOpenMenu(null);
    if (n.playlistId) {
      const pl = state.playlists.find((p) => p.id === n.playlistId);
      const isOwner = pl && pl.ownerId === currentUser.id;
      const tab = isOwner && n.type === 'digest' ? 'queue' : !isOwner ? 'suggestions' : 'playlist';
      navigate(`/playlist/${n.playlistId}?tab=${tab}`);
    }
  };

  const switchUser = (u) => {
    dispatch({ type: 'SWITCH_USER', userId: u.id });
    setOpenMenu(null);
    if (activePlaylist && getAccess(activePlaylist, u.id) === 'none') navigate('/');
    pushToast({
      tone: 'info',
      title: `Viewing as ${u.name}`,
      body: `${u.role} · ${u.plan}`,
      duration: 3200,
    });
  };

  const resetDemo = () => {
    dispatch({ type: 'RESET_DEMO' });
    setOpenMenu(null);
    navigate('/');
    pushToast({
      tone: 'info',
      title: 'Demo reset',
      body: 'Playlists, queue and notifications are back to their starting point.',
      duration: 3600,
    });
  };

  return (
    <header className="topbar" ref={wrapRef}>
      <div className="topbar-left">
        {activePlaylist ? (
          <>
            <button type="button" className="icon-btn topbar-back" onClick={goBack} aria-label="Go back">
              <ArrowLeft size={19} />
            </button>
            <div className="topbar-crumb">
              <span>Library</span>
              <span className="crumb-sep">/</span>
              <strong>{activePlaylist.title}</strong>
            </div>
          </>
        ) : (
          <div className="topbar-crumb">
            <span className="topbar-mobile-brand">
              <span className="brand-mark brand-mark-sm">
                <span className="brand-bar b1" />
                <span className="brand-bar b2" />
                <span className="brand-bar b3" />
              </span>
            </span>
            <span>Home</span>
            <span className="crumb-sep">/</span>
            <strong>Your library</strong>
          </div>
        )}
      </div>

      <div className="topbar-right">
        <button type="button" className="topbar-guide" onClick={onOpenGuide}>
          <HelpCircle size={17} />
          <span>Demo guide</span>
        </button>

        <button
          type="button"
          className={`icon-btn ${openMenu === 'notifications' ? 'is-active' : ''}`}
          aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
          aria-expanded={openMenu === 'notifications'}
          onClick={() => setOpenMenu(openMenu === 'notifications' ? null : 'notifications')}
        >
          <Bell size={19} />
          {unreadCount > 0 && <span className="bell-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>}
        </button>

        <button
          type="button"
          className={`profile-trigger ${openMenu === 'profile' ? 'is-active' : ''}`}
          aria-label="Profile and demo profiles"
          aria-expanded={openMenu === 'profile'}
          onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
        >
          <Avatar user={currentUser} size="sm" />
          <span className="profile-trigger-copy">
            <span className="profile-trigger-name">{currentUser.name}</span>
            <span className="profile-trigger-role">{currentUser.role.split(' · ')[0]}</span>
          </span>
          <ChevronDown size={15} />
        </button>

        {openMenu === 'notifications' && (
          <div className="dropdown notif-dropdown" role="menu" aria-label="Notifications">
            <div className="dropdown-head">
              <div>
                <div className="dropdown-title">Notifications</div>
                <div className="dropdown-sub">{unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}</div>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => dispatch({ type: 'MARK_NOTIFICATIONS_READ' })}
                >
                  <CheckCheck size={14} /> Mark all read
                </button>
              )}
            </div>
            <div className="notif-list">
              {notifications.length === 0 && (
                <div className="notif-empty">
                  <Bell size={22} />
                  <p>No notifications yet.</p>
                  <span>Review or suggest a song to see updates here.</span>
                </div>
              )}
              {notifications.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  className={`notif-item ${n.read ? '' : 'is-unread'}`}
                  onClick={() => handleNotificationClick(n)}
                >
                  <NotificationIcon type={n.type} />
                  <span className="notif-copy">
                    <span className="notif-title">{n.title}</span>
                    <span className="notif-body">{n.body}</span>
                    <span className="notif-time">{timeAgo(n.createdAt)}</span>
                  </span>
                  {!n.read && <span className="notif-dot" aria-label="Unread" />}
                </button>
              ))}
            </div>
            <div className="dropdown-foot">
              In-app notifications only · quiet hours respected in the real product
            </div>
          </div>
        )}

        {openMenu === 'profile' && (
          <div className="dropdown profile-dropdown" role="menu" aria-label="Demo profiles">
            <div className="profile-card">
              <Avatar user={currentUser} size="lg" />
              <div>
                <div className="profile-card-name">{currentUser.fullName}</div>
                <div className="profile-card-role">{currentUser.role}</div>
                <div className="profile-card-meta">{currentUser.plan} · Demo profile</div>
              </div>
            </div>

            <div className="dropdown-section-label">
              <Sparkles size={13} /> Switch demo profile
            </div>
            <div className="profile-list">
              {USERS.filter((u) => u.demo).map((u) => {
                const active = u.id === currentUser.id;
                const owns = state.playlists.filter((p) => p.ownerId === u.id).map((p) => p.title);
                return (
                  <button
                    type="button"
                    key={u.id}
                    className={`profile-option ${active ? 'is-active' : ''}`}
                    onClick={() => switchUser(u)}
                  >
                    <Avatar user={u} size="sm" />
                    <span className="profile-option-copy">
                      <span className="profile-option-name">{u.name}</span>
                      <span className="profile-option-role">
                        {owns.length ? `Owns ${owns.join(', ')}` : u.role}
                      </span>
                    </span>
                    {active && <Check size={16} className="profile-check" />}
                  </button>
                );
              })}
            </div>

            <div className="dropdown-divider" />
            <button
              type="button"
              className="menu-action"
              onClick={() => {
                setOpenMenu(null);
                onOpenFeedback();
              }}
            >
              <MessageSquareText size={16} /> Pilot feedback <span className="menu-hint">2 min</span>
            </button>
            <button
              type="button"
              className="menu-action"
              onClick={() => {
                setOpenMenu(null);
                onOpenGuide();
              }}
            >
              <HelpCircle size={16} /> Demo guide
            </button>
            <button type="button" className="menu-action" onClick={resetDemo}>
              <RotateCcw size={16} /> Reset demo
            </button>
            <div className="dropdown-foot">
              Curator Mode is an academic concept prototype. Not affiliated with or endorsed by Spotify.
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
