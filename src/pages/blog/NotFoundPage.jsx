import { Link } from 'react-router-dom';

export default function NotFoundPage({ message = 'La página que buscas no existe.' }) {
  return (
    <main className="center-state not-found">
      <span className="kicker">Error 404</span>
      <h2>No encontramos esta página</h2>
      <p>{message}</p>
      <Link to="/" className="btn btn-outline">Ir al inicio</Link>
    </main>
  );
}
