import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { Spinner } from '../../components/ui';
import { formatDate } from '../../utils/format';

function Cover({ src, label = 'imagen' }) {
  return src ? <img className="cover" src={src} alt="" loading="lazy" /> : <div className="cover cover-empty">{label}</div>;
}

export default function HomePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'ZukeDevBlog';
    api.listPublicPosts().then(setData).catch((err) => setError(err.message));
  }, []);

  const [featured, ...rest] = data?.posts || [];

  return (
    <main>
      <section className="hero">
        <h1>Notas de un<br /><em>desarrollador.</em></h1>
        <p>Viajes, código y lo que voy aprendiendo en el camino. Un blog personal de Hector.</p>
      </section>

      {error && <div className="center-state"><h2>No se pudo cargar el blog</h2><p>{error}</p></div>}
      {!data && !error && <Spinner />}
      {data && data.total === 0 && (
        <div className="center-state"><h2>Todavía no hay posts</h2><p>Vuelve pronto: el primer post viene en camino.</p></div>
      )}

      {featured && (
        <section className="featured-wrap">
          <Link to={`/posts/${featured.slug}`} className="featured">
            <Cover src={featured.coverImage} label="imagen principal" />
            <div className="featured-text">
              <span className="kicker">Más reciente</span>
              <h2>{featured.title}</h2>
              <p>{featured.subtitle}</p>
              <span className="meta">{featured.author.name} · {formatDate(featured.createdAt)}</span>
            </div>
          </Link>
        </section>
      )}

      {rest.length > 0 && (
        <section className="post-grid" aria-label="Posts recientes">
          {rest.map((post) => (
            <Link to={`/posts/${post.slug}`} className="post-card" key={post.slug}>
              <Cover src={post.coverImage} />
              <span className="kicker">{formatDate(post.createdAt)}</span>
              <h3>{post.title}</h3>
              <p>{post.subtitle}</p>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}
