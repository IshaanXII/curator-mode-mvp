import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { USER_BY_ID, COVER_INFO, SONG_BY_ID } from '../data/seed';

const AV_SIZES = { xs: 22, sm: 28, md: 34, lg: 44, xl: 64 };

export function Avatar({ user, size = 'md', className = '', title }) {
  const u = typeof user === 'string' ? USER_BY_ID[user] : user;
  const px = AV_SIZES[size] || 34;
  if (!u) return null;
  return (
    <span
      className={`avatar ${className}`}
      style={{ '--av-color': u.color, '--av-size': `${px}px` }}
      title={title || `${u.name} · ${u.role}`}
      aria-label={u.name}
      role="img"
    >
      {u.initial || u.name?.[0] || '?'}
    </span>
  );
}

export function AvatarStack({ ids = [], extra = 0, size = 'sm' }) {
  const shown = ids.slice(0, 3);
  return (
    <div className="avatar-stack" aria-label={`${ids.length + extra} collaborators`}>
      {shown.map((id) => (
        <Avatar key={id} user={id} size={size} />
      ))}
      {ids.length + extra > 3 && (
        <span className="avatar avatar-more" style={{ '--av-size': `${AV_SIZES[size]}px` }}>
          +{ids.length + extra - 3}
        </span>
      )}
    </div>
  );
}

function initials(title = '') {
  const words = title.replace(/[^a-zA-Z0-9 ]/g, '').split(' ').filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function CoverArt({ playlist, cover, title, size = '100%', className = '', showLabel = true }) {
  const c = cover || (playlist ? COVER_INFO[playlist.id] : null) || { a: '#1DB954', b: '#0B3D2E', c: '#B7FF5A', motif: 'sunset' };
  const name = title || playlist?.title || 'Playlist';
  return (
    <div
      className={`cover motif-${c.motif || 'sunset'} ${className}`}
      style={{ '--a': c.a, '--b': c.b, '--c': c.c, '--cover-size': typeof size === 'number' ? `${size}px` : size }}
      aria-hidden="true"
    >
      <span className="cover-blob" />
      <span className="cover-ring" />
      <span className="cover-lines" />
      <span className="cover-initials">{initials(name)}</span>
      {showLabel && <span className="cover-label">{name}</span>}
    </div>
  );
}

export function SongArt({ song, songId, size = 44, className = '', rounded = 8 }) {
  const s = song || SONG_BY_ID[songId];
  if (!s) return null;
  return (
    <div
      className={`song-art ${className}`}
      style={{
        '--a': s.art[0],
        '--b': s.art[1],
        '--art-size': typeof size === 'number' ? `${size}px` : size,
        '--art-radius': `${rounded}px`,
      }}
      aria-hidden="true"
    >
      <span className="song-art-letter">{initials(s.title).slice(0, 1)}</span>
      <span className="song-art-groove" />
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`toggle ${checked ? 'is-on' : ''}`}
      onClick={onChange}
    >
      <span className="toggle-knob" />
    </button>
  );
}

export function Equalizer({ active = true }) {
  return (
    <span className={`equalizer ${active ? 'is-active' : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

export function Modal({ children, onClose, size = 'md', className = '', labelledBy }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const prevActive = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    if (panel) {
      panel.focus({ preventScroll: true });
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (e.key === 'Tab' && panel) {
        const nodes = panel.querySelectorAll(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (prevActive && prevActive.focus) prevActive.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCloseRef.current?.();
      }}
    >
      <div
        ref={panelRef}
        className={`modal-panel modal-${size} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

export function ModalHeader({ icon, eyebrow, title, subtitle, onClose, id }) {
  return (
    <div className="modal-head">
      <div className="modal-head-main">
        {icon && <div className="modal-icon">{icon}</div>}
        <div>
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h2 id={id} className="modal-title">{title}</h2>
          {subtitle && <p className="modal-sub">{subtitle}</p>}
        </div>
      </div>
      <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label="Close dialog">
        <X size={18} />
      </button>
    </div>
  );
}

export function EmptyState({ icon, title, body, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  );
}
