import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock3,
  Headphones,
  HelpCircle,
  ListMusic,
  Play,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useStore, getAccess } from '../store';
import { SONG_BY_ID, USER_BY_ID, timeAgo } from '../data/seed';
import { Avatar, AvatarStack, CoverArt, SongArt } from '../components/ui';

const HERO_COPY = {
  'flat-4': 'Your flatmates have been busy. Preview, approve or decline before tonight’s dinner.',
  'family-party': 'A few suggestions before the weekend. Add all, clear some, or keep the good ones.',
  default: 'A few songs are waiting for your ear. Preview them before they join the playlist.',
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Home({ onOpenGuide }) {
  const { state, currentUser, pushToast } = useStore();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [bannerHidden, setBannerHidden] = useState(() => {
    try {
      return localStorage.getItem('cm_banner_hidden') === '1';
    } catch {
      return false;
    }
  });

  const myPlaylists = useMemo(
    () => state.playlists.filter((p) => getAccess(p, currentUser.id) !== 'none'),
    [state.playlists, currentUser.id]
  );
  const ownedPlaylists = myPlaylists.filter((p) => p.ownerId === currentUser.id);
  const sharedPlaylists = myPlaylists.filter((p) => p.ownerId !== currentUser.id);

  const pendingByPlaylist = (playlistId) =>
    state.suggestions
      .filter((s) => s.playlistId === playlistId && s.status === 'pending')
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const ownedDigests = ownedPlaylists
    .map((p) => ({ playlist: p, pending: pendingByPlaylist(p.id) }))
    .filter((x) => x.pending.length > 0);

  const myPending = state.suggestions
    .filter((s) => s.suggestedBy === currentUser.id && s.status === 'pending')
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map((s) => ({ ...s, playlist: state.playlists.find((p) => p.id === s.playlistId) }))
    .filter((s) => s.playlist);

  const recentDecisions = state.suggestions
    .filter(
      (s) =>
        s.suggestedBy === currentUser.id &&
        (s.status === 'approved' || s.status === 'declined') &&
        s.decidedAt &&
        Date.now() - new Date(s.decidedAt).getTime() < 1000 * 60 * 60 * 24 * 7
    )
    .sort((a, b) => new Date(b.decidedAt) - new Date(a.decidedAt))
    .slice(0, 3)
    .map((s) => ({ ...s, playlist: state.playlists.find((p) => p.id === s.playlistId) }))
    .filter((s) => s.playlist);

  const filtered = filter === 'owned' ? ownedPlaylists : filter === 'shared' ? sharedPlaylists : myPlaylists;

  const hideBanner = () => {
    setBannerHidden(true);
    try {
      localStorage.setItem('cm_banner_hidden', '1');
    } catch {
      /* ignore */
    }
  };

  const continuingAs = () => {
    if (ownedDigests.length > 0) {
      return {
        title: 'Owner view',
        text: `Open ${ownedDigests[0].playlist.title} → Review queue to approve, decline or undo. Then switch profile (top right) to Mohit to see the contributor side.`,
      };
    }
    if (myPending.length > 0) {
      return {
        title: 'Contributor view',
        text: `Your song is waiting in ${myPending[0].playlist.title}. Open “Your suggestions” to track or withdraw it. Switch to the playlist owner to review it.`,
      };
    }
    return {
      title: 'Prototype demo',
      text: 'Switch profile (top right) to Aisha to try the owner review queue, or open Demo guide for a two-minute walkthrough.',
    };
  };
  const banner = continuingAs();

  return (
    <div className="home page-wrap">
      <header className="home-head">
        <div>
          <div className="eyebrow">E630 Product Management · Team Banerjee</div>
          <h1>
            {greeting()}, {currentUser.name}.
          </h1>
          <p className="home-sub">
            Shared playlists, minus the cleanup. Here’s what needs your ear today.
          </p>
        </div>
        <button type="button" className="btn btn-ghost home-guide-btn" onClick={onOpenGuide}>
          <HelpCircle size={17} /> How to demo
        </button>
      </header>

      {!bannerHidden && (
        <div className="demo-banner">
          <span className="demo-banner-icon">
            <Sparkles size={18} />
          </span>
          <div className="demo-banner-copy">
            <strong>{banner.title}</strong>
            <span>{banner.text}</span>
          </div>
          <button type="button" className="icon-btn demo-banner-close" onClick={hideBanner} aria-label="Hide demo tip">
            <X size={16} />
          </button>
        </div>
      )}

      {ownedDigests.map(({ playlist, pending }) => (
        <section className="digest-hero" key={playlist.id} aria-label={`${pending.length} songs waiting in ${playlist.title}`}>
          <div className="digest-art">
            <CoverArt playlist={playlist} size={172} />
            <span className="digest-badge">
              <ListMusic size={14} /> {pending.length} waiting
            </span>
          </div>
          <div className="digest-main">
            <div className="eyebrow eyebrow-green">Needs your ear</div>
            <h2>
              {pending.length} {pending.length === 1 ? 'song is' : 'songs are'} waiting in {playlist.title}
            </h2>
            <p>{HERO_COPY[playlist.id] || HERO_COPY.default}</p>
            <div className="digest-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => navigate(`/playlist/${playlist.id}?tab=queue`)}
              >
                <ShieldCheck size={18} /> Review suggestions
              </button>
              <Link to={`/playlist/${playlist.id}`} className="btn btn-ghost btn-lg">
                Open playlist
              </Link>
              <span className="digest-owner-note">
                <span className="mini-live-dot" /> Only you can approve
              </span>
            </div>
          </div>
          <div className="digest-preview" aria-label="Oldest suggestions first">
            <div className="digest-preview-head">
              <span>Oldest first</span>
              <span>{playlist.reviewEnabled ? 'Review is on' : 'Review is off'}</span>
            </div>
            {pending.slice(0, 3).map((s) => {
              const song = SONG_BY_ID[s.songId];
              const user = USER_BY_ID[s.suggestedBy];
              return (
                <div className="digest-song" key={s.id}>
                  <SongArt song={song} size={42} />
                  <div className="digest-song-copy">
                    <strong>{song.title}</strong>
                    <span>
                      {song.artist} · {timeAgo(s.createdAt)}
                    </span>
                  </div>
                  <Avatar user={user} size="xs" />
                </div>
              );
            })}
            <div className="digest-preview-foot">
              <Headphones size={14} /> Pending songs never play until you decide.
            </div>
          </div>
        </section>
      ))}

      {(myPending.length > 0 || recentDecisions.length > 0) && (
        <section className="activity-panel" aria-label="Your suggestions">
          <div className="activity-head">
            <div>
              <div className="eyebrow eyebrow-blue">Your suggestions</div>
              <h3>{myPending.length > 0 ? `${myPending.length} waiting for a decision` : 'Recent decisions'}</h3>
            </div>
            <span className="activity-note">
              <Clock3 size={14} /> Contributors see a status, never a silent rejection
            </span>
          </div>
          <div className="activity-list">
            {myPending.map((s) => {
              const song = SONG_BY_ID[s.songId];
              const owner = USER_BY_ID[s.playlist.ownerId];
              return (
                <Link to={`/playlist/${s.playlist.id}?tab=suggestions`} className="activity-row" key={s.id}>
                  <SongArt song={song} size={44} />
                  <div className="activity-row-copy">
                    <strong>{song.title}</strong>
                    <span>
                      {s.playlist.title} · sent {timeAgo(s.createdAt)}
                    </span>
                  </div>
                  <span className="status-chip status-pending">
                    <Clock3 size={13} /> Waiting on {owner.name}
                  </span>
                  <ArrowRight size={17} className="activity-arrow" />
                </Link>
              );
            })}
            {myPending.length === 0 &&
              recentDecisions.map((s) => {
                const song = SONG_BY_ID[s.songId];
                const owner = USER_BY_ID[s.playlist.ownerId];
                return (
                  <Link to={`/playlist/${s.playlist.id}?tab=suggestions`} className="activity-row" key={s.id}>
                    <SongArt song={song} size={44} />
                    <div className="activity-row-copy">
                      <strong>{song.title}</strong>
                      <span>
                        {s.playlist.title} · decided {timeAgo(s.decidedAt)}
                      </span>
                    </div>
                    <span className={`status-chip ${s.status === 'approved' ? 'status-approved' : 'status-declined'}`}>
                      {s.status === 'approved' ? (
                        <>
                          <ThumbsUp size={13} /> Added by {owner.name}
                        </>
                      ) : (
                        <>Not added</>
                      )}
                    </span>
                    <ArrowRight size={17} className="activity-arrow" />
                  </Link>
                );
              })}
          </div>
        </section>
      )}

      <section className="library-section">
        <div className="section-head">
          <h2>
            Your playlists <span className="count-badge">{myPlaylists.length}</span>
          </h2>
          <div className="chip-row" role="tablist" aria-label="Filter playlists">
            {[
              { id: 'all', label: 'All', count: myPlaylists.length },
              { id: 'owned', label: 'Owned by you', count: ownedPlaylists.length },
              { id: 'shared', label: 'Shared with you', count: sharedPlaylists.length },
            ].map((f) => (
              <button
                type="button"
                key={f.id}
                role="tab"
                aria-selected={filter === f.id}
                className={`chip ${filter === f.id ? 'is-active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label} <span className="chip-count">{f.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="playlist-grid">
          {filtered.map((p) => {
            const isOwner = p.ownerId === currentUser.id;
            const owner = USER_BY_ID[p.ownerId];
            const pending = pendingByPlaylist(p.id).length;
            const myPendingHere = state.suggestions.filter(
              (s) => s.playlistId === p.id && s.suggestedBy === currentUser.id && s.status === 'pending'
            ).length;
            return (
              <Link to={`/playlist/${p.id}`} className="playlist-card" key={p.id}>
                <div className="playlist-card-art">
                  <CoverArt playlist={p} size="100%" showLabel={false} />
                  <span className="card-play" aria-hidden="true">
                    <Play size={20} fill="currentColor" />
                  </span>
                  {isOwner && pending > 0 && (
                    <span className="card-float-badge">
                      <ListMusic size={13} /> {pending} waiting
                    </span>
                  )}
                  {!isOwner && myPendingHere > 0 && (
                    <span className="card-float-badge card-float-blue">
                      <Clock3 size={13} /> Your song is in review
                    </span>
                  )}
                </div>
                <div className="playlist-card-body">
                  <div className="playlist-card-title">{p.title}</div>
                  <p className="playlist-card-desc">{p.description}</p>
                  <div className="playlist-card-owner">
                    <Avatar user={owner} size="xs" />
                    <span>{isOwner ? 'Owned by you' : `Shared by ${owner.name}`}</span>
                    <span className="dot">·</span>
                    <span>{p.collaboratorCount} collaborators</span>
                  </div>
                  <div className="playlist-card-foot">
                    <span className={`mode-pill ${p.reviewEnabled ? 'is-on' : ''}`}>
                      {p.reviewEnabled ? (
                        <>
                          <ShieldCheck size={13} /> Review on
                        </>
                      ) : (
                        <>
                          <Users size={13} /> Open collab
                        </>
                      )}
                    </span>
                    <span className="track-count">
                      {p.tracks.length} songs · {Math.max(1, Math.round(p.tracks.reduce((sum, t) => sum + SONG_BY_ID[t.songId].duration, 0) / 60))} min
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="how-strip" aria-label="How Curator Mode works">
        <div className="how-head">
          <div>
            <div className="eyebrow eyebrow-green">Curator Mode in 10 seconds</div>
            <h2>Let your people add. Keep the vibe.</h2>
          </div>
          <button type="button" className="link-btn" onClick={onOpenGuide}>
            Open demo guide <ArrowRight size={15} />
          </button>
        </div>
        <div className="how-grid">
          <div className="how-step">
            <span className="how-icon">
              <ShieldCheck size={20} />
            </span>
            <strong>Turn on review</strong>
            <p>One switch, one playlist. Off by default; open collaboration stays open everywhere else.</p>
          </div>
          <div className="how-step">
            <span className="how-icon">
              <UserPlus size={20} />
            </span>
            <strong>Friends still suggest</strong>
            <p>They add a song without the group-chat debate. It waits in a queue — it never plays yet.</p>
          </div>
          <div className="how-step">
            <span className="how-icon">
              <ThumbsUp size={20} />
            </span>
            <strong>You approve in one tap</strong>
            <p>Preview, approve or decline. Five-second undo. Contributors get a clear status, not silence.</p>
          </div>
        </div>
      </section>

      <footer className="home-foot">
        <span>Curator Mode · Concept prototype for E630 Product Management · Team Banerjee (Abhijit Banerjee)</span>
        <span>Not affiliated with or endorsed by Spotify. Demo audio previews are original synthesized loops.</span>
      </footer>
    </div>
  );
}
