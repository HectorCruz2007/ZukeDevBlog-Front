// Componentes pequeños que se usan en todo el front.
import { forwardRef, useEffect, useRef } from 'react';

export function Logo({ onDark = false, size = 18 }) {
  return (
    <span className={`logo${onDark ? ' on-dark' : ''}`} style={{ fontSize: size }}>
      zuke<span>/</span>dev
    </span>
  );
}

export const Button = forwardRef(function Button({ variant = 'primary', size, block, className = '', ...props }, ref) {
  const classes = ['btn', `btn-${variant}`, size === 'sm' && 'btn-sm', block && 'btn-block', className]
    .filter(Boolean)
    .join(' ');
  return <button ref={ref} type="button" className={classes} {...props} />;
});

const STATUS_LABELS = {
  published: 'Publicado',
  draft: 'Borrador',
  in_progress: 'En proceso',
  ready: 'Listo',
  failed: 'Fallido',
};

export function StatusPill({ status }) {
  return (
    <span className={`pill pill-${status}`}>
      <i aria-hidden="true" />
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function Spinner({ label = 'Cargando…' }) {
  return (
    <div className="center-state" role="status">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export function Alert({ type = 'info', children }) {
  if (!children) return null;
  return <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : undefined}><span>{children}</span></div>;
}

export function ConfirmDialog({ title, message, confirmLabel = 'Confirmar', danger, busy, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="card modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="dialog-title">{title}</h2>
        <p className="muted">{message}</p>
        <div className="modal-actions">
          <Button variant="outline" ref={cancelRef} onClick={onCancel} disabled={busy}>Cancelar</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy}>
            {busy ? 'Un momento…' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
