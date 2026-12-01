import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { Spinner } from '../../components/ui';
import { BlockList } from '../../components/blocks/BlockView';
import { formatDate, readingMinutes } from '../../utils/format';
import NotFoundPage from './NotFoundPage';

const counted = new Set(); // evita contar dos veces en la misma carga (React StrictMode)

/** Registra una visita por post y por sesión del navegador. */
function countView(slug) {
  const key = `zukedev.viewed.${slug}`;
  try {
    if (counted.has(slug) || sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    if (counted.has(slug)) return;
  }
  counted.add(slug);
  api.registerView(slug).catch(() => {}); // si falla, el post se muestra igual
}

export default function PostPage() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setPost(null);
    setError(null);
    api.getPublicPost(slug)
      .then((data) => { setPost(data); document.title = `${data.title} · ZukeDevBlog`; countView(slug); })
      .catch(setError);
  }, [slug]);

  if (error?.status === 404) return <NotFoundPage message="Este post no existe o todavía no se ha publicado en el blog." />;
  if (error) return <div className="center-state"><h2>No se pudo cargar el post</h2><p>{error.message}</p></div>;
  if (!post) return <Spinner />;

  return (
    <main className="article-wrap">
      <article className="article">
        <Link to="/" className="back">← Volver a todos los posts</Link>
        <h1 className="art-title">{post.title}</h1>
        <p className="art-lead">{post.subtitle}</p>
        <div className="byline">
          <span className="avatar" aria-hidden="true">{post.author.name[0]}</span>
          <span><b>{post.author.name}</b> · {formatDate(post.createdAt)} · {readingMinutes(post.blocks)} min de lectura</span>
        </div>
        {post.coverImage && <img className="art-cover wide" src={post.coverImage} alt="" />}
        <BlockList blocks={post.blocks} />
      </article>
    </main>
  );
}
