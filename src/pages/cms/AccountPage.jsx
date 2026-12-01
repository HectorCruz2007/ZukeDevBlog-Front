import { useState } from 'react';
import { Alert, Button } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const MIN_LENGTH = 8;

export default function AccountPage() {
  const { user, changePassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState({});
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setDone(false);
    setError('');
    const problems = {};
    if (!current) problems.current = 'Escribe tu contraseña actual.';
    if (next.length < MIN_LENGTH) problems.next = `Debe tener al menos ${MIN_LENGTH} caracteres.`;
    else if (next === current) problems.next = 'Debe ser distinta de la actual.';
    if (repeat !== next) problems.repeat = 'No coincide con la contraseña nueva.';
    setFieldError(problems);
    if (Object.keys(problems).length) return;

    setBusy(true);
    try {
      await changePassword(current, next);
      setCurrent('');
      setNext('');
      setRepeat('');
      setDone(true);
    } catch (err) {
      const fields = err.fields || [];
      setFieldError({
        ...(fields.includes('currentPassword') && { current: err.message }),
        ...(fields.includes('newPassword') && { next: err.message }),
      });
      if (!fields.length) setError(err.message); // por ejemplo el 429 de demasiados intentos
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Mi cuenta</h1>
          <p>{user?.name} · administrador. Cambia aquí tu contraseña.</p>
        </div>
      </div>

      <form className="card account-card" onSubmit={handleSubmit} noValidate>
        <h3>Cambiar contraseña</h3>
        <p className="hint">
          Al cambiarla, las sesiones abiertas en otros navegadores se cierran. Usa mínimo {MIN_LENGTH} caracteres.
        </p>
        <Alert type="ok">{done && 'Contraseña actualizada. Tu sesión sigue abierta.'}</Alert>
        <Alert type="error">{error}</Alert>

        <div className="field">
          <label htmlFor="current">Contraseña actual</label>
          <input id="current" type="password" autoComplete="current-password" value={current}
            className={`input${fieldError.current ? ' has-error' : ''}`} onChange={(e) => setCurrent(e.target.value)} />
          {fieldError.current && <p className="field-error">{fieldError.current}</p>}
        </div>
        <div className="field">
          <label htmlFor="new">Contraseña nueva</label>
          <input id="new" type="password" autoComplete="new-password" value={next}
            className={`input${fieldError.next ? ' has-error' : ''}`} onChange={(e) => setNext(e.target.value)} />
          {fieldError.next && <p className="field-error">{fieldError.next}</p>}
        </div>
        <div className="field">
          <label htmlFor="repeat">Repite la contraseña nueva</label>
          <input id="repeat" type="password" autoComplete="new-password" value={repeat}
            className={`input${fieldError.repeat ? ' has-error' : ''}`} onChange={(e) => setRepeat(e.target.value)} />
          {fieldError.repeat && <p className="field-error">{fieldError.repeat}</p>}
        </div>
        <div>
          <Button type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Cambiar contraseña'}</Button>
        </div>
      </form>
    </>
  );
}
