import React, { useEffect } from 'react';
import { CheckCircle2, Info, Undo2, X, AlertCircle } from 'lucide-react';
import { useStore } from '../store';

function ToastItem({ toast, onDismiss }) {
  const duration = toast.duration || 4500;
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), duration);
    return () => clearTimeout(timer);
  }, [toast.id, duration, onDismiss]);

  const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'warn' ? AlertCircle : Info;

  return (
    <div className={`toast toast-${toast.tone || 'info'}`} role="status">
      <span className="toast-icon">
        <Icon size={18} />
      </span>
      <div className="toast-copy">
        {toast.title && <div className="toast-title">{toast.title}</div>}
        {toast.body && <div className="toast-body">{toast.body}</div>}
      </div>
      {toast.actionLabel && (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            toast.onAction?.();
            onDismiss(toast.id);
          }}
        >
          {toast.actionIcon === 'undo' && <Undo2 size={14} />}
          {toast.actionLabel}
        </button>
      )}
      <button type="button" className="toast-close" onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification">
        <X size={15} />
      </button>
      <span className="toast-timer" style={{ animationDuration: `${duration}ms` }} />
    </div>
  );
}

export default function Toasts() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;
  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={dismissToast} />
      ))}
    </div>
  );
}
