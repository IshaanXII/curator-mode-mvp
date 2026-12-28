import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, HelpCircle, MessageSquareText, ShieldCheck, Sparkles } from 'lucide-react';
import { useStore, getAccess } from '../store';
import { CoverArt } from './ui';

export default function Sidebar({ onOpenGuide, onOpenFeedback }) {
  const { state, currentUser } = useStore();
  const location = useLocation();
  const myPlaylists = state.playlists.filter((p) => getAccess(p, currentUser.id) !== 'none');
  const ownedPending = (playlistId) =>
    state.suggestions.filter((s) => s.playlistId === playlistId && s.status === 'pending').length;

  return (
    <aside className="sidebar" aria-label="Primary navigation">
      <NavLink to="/" className="brand" aria-label="Curator Mode home">
        <span className="brand-mark">
          <span className="brand-bar b1" />
          <span className="brand-bar b2" />
          <span className="brand-bar b3" />
        </span>
        <span className="brand-copy">
          <span className="brand-name">Curator Mode</span>
          <span className="brand-sub">A concept for Spotify</span>
        </span>
      </NavLink>

      <nav className="side-nav" aria-label="Explore">
        <NavLink to="/" end className={({ isActive }) => `side-link ${isActive ? 'is-active' : ''}`}>
          <Home size={19} />
          <span>Home</span>
        </NavLink>
        <button type="button" className="side-link" onClick={onOpenGuide}>
          <HelpCircle size={19} />
          <span>Demo guide</span>
        </button>
        <button type="button" className="side-link" onClick={onOpenFeedback}>
          <MessageSquareText size={19} />
          <span>Pilot feedback</span>
          <span className="side-pill">2 min</span>
        </button>
      </nav>

      <div className="side-section-head">
        <span>Your Library</span>
        <span className="side-count">{myPlaylists.length}</span>
      </div>
      <div className="side-library">
        {myPlaylists.map((p) => {
          const isOwner = p.ownerId === currentUser.id;
          const pending = ownedPending(p.id);
          const active = location.pathname === `/playlist/${p.id}`;
          return (
            <NavLink
              key={p.id}
              to={`/playlist/${p.id}`}
              className={() => `side-playlist ${active ? 'is-active' : ''}`}
            >
              <CoverArt playlist={p} size={42} showLabel={false} />
              <span className="side-playlist-copy">
                <span className="side-playlist-title">{p.title}</span>
                <span className="side-playlist-meta">
                  {isOwner ? (
                    <>
                      <ShieldCheck size={12} /> {p.reviewEnabled ? 'Review on' : 'You own it'}
                    </>
                  ) : (
                    <>by {p.ownerId === 'aisha' ? 'Aisha' : p.ownerId[0].toUpperCase() + p.ownerId.slice(1)}</>
                  )}
                </span>
              </span>
              {isOwner && pending > 0 && <span className="side-badge">{pending}</span>}
            </NavLink>
          );
        })}
      </div>

      <div className="sidebar-foot">
        <div className="proto-chip">
          <Sparkles size={13} /> Concept prototype · v0.1
        </div>
        <p>
          E630 Product Management
          <br />
          Team Banerjee · FORE School of Management
        </p>
      </div>
    </aside>
  );
}
