import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Alert, Button, Logo } from '../../components/ui';

export default function LoginPage() {
  const { user, login, notice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={location.state?.from || '/cms/posts'} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Escribe tu correo y tu contraseña.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(email.trim(), password);
      navigate(location.state?.from || '/cms/posts', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <section className="login-art">
        <Logo onDark />
        <div>
          <h1>Escribe.<br />Publica.<br /><em>Genera.</em></h1>
          <p>Panel de administración de ZukeDevBlog. Desde aquí se crean los posts que después se publican en el blog.</p>
        </div>
        <pre className="login-code"><b>POST</b> /api/v1/auth/login{'\n'}{'{ "email": "hector@mail.com", "password": "••••••" }'}</pre>
      </section>

      <section className="login-side">
        <form className="card login-card" onSubmit={handleSubmit} noValidate>
          <h2>Iniciar sesión</h2>
          <p className="sub">Acceso solo para el administrador del blog.</p>
          <Alert type="info">{notice}</Alert>
          <div className="field">
            <label htmlFor="email">Correo</label>
            <input id="email" className="input" type="email" autoComplete="username" autoFocus
              value={email} onChange={(e) => setEmail(e.target.value)} placeholder="hector@mail.com" />
          </div>
          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <input id="password" className="input" type="password" autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Alert type="error">{error}</Alert>
          <Button type="submit" variant="dark" block disabled={busy} style={{ height: 48 }}>
            {busy ? 'Entrando…' : 'Entrar'}
          </Button>
          <Link to="/" className="back-link">← Volver al blog</Link>
        </form>
      </section>
    </div>
  );
}
