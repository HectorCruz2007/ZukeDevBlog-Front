import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Logo } from './ui';

/** Protege las rutas del CMS: sin sesión de admin manda al login. */
export function RequireAdmin({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

function NavItem({ to, end, children }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
      <span className="nav-dot" aria-hidden="true" />
      {children}
    </NavLink>
  );
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const inPosts = pathname.startsWith('/cms/posts') && pathname !== '/cms/posts/new';

  return (
    <div className="admin">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Logo onDark />
          <span>CMS · Administración</span>
        </div>
        <nav className="sidebar-nav" aria-label="Menú del CMS">
          <p className="nav-label">Resumen</p>
          <NavItem to="/cms/metricas">Métricas</NavItem>
          <p className="nav-label">Contenido</p>
          <NavLink to="/cms/posts" className={() => `nav-item${inPosts ? ' active' : ''}`}>
            <span className="nav-dot" aria-hidden="true" />
            Posts
          </NavLink>
          <NavItem to="/cms/posts/new">Nuevo post</NavItem>
          <NavItem to="/cms/plantillas">Plantillas</NavItem>
          <NavItem to="/cms/landing">Landing</NavItem>
          <p className="nav-label">Sitio</p>
          <NavItem to="/cms/sitio">Generar sitio</NavItem>
          <a className="nav-item" href="/" target="_blank" rel="noreferrer">
            <span className="nav-dot" aria-hidden="true" />
            Ver blog ↗
          </a>
          <a className="nav-item" href="/landing-preview/" target="_blank" rel="noreferrer">
            <span className="nav-dot" aria-hidden="true" />
            Ver landing ↗
          </a>
          <p className="nav-label">Cuenta</p>
          <NavItem to="/cms/cuenta">Mi cuenta</NavItem>
        </nav>
        <div className="sidebar-user">
          <div className="avatar" aria-hidden="true">{user?.name?.[0] || '?'}</div>
          <div>
            <div className="sidebar-user-name">{user?.name}</div>
            <button className="sidebar-logout" onClick={() => logout()}>admin · Cerrar sesión</button>
          </div>
        </div>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}

export function BlogLayout() {
  return (
    <div className="blog">
      <header className="blog-topbar">
        <Link to="/" aria-label="Inicio"><Logo /></Link>
        <nav className="blog-links" aria-label="Blog">
          <NavLink to="/" end>Inicio</NavLink>
        </nav>
      </header>
      <Outlet />
      <footer className="blog-footer">
        <Logo size={14} />
        <span>
          © 2026 ZukeDevBlog · Hecho por Hector · Vista previa local (el blog publicado está en GitHub Pages) · <Link to="/cms/posts">Panel de administración</Link>
        </span>
      </footer>
    </div>
  );
}
