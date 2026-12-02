import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { Alert, Button, ConfirmDialog, Spinner, StatusPill } from '../../components/ui';
import { formatDateTime } from '../../utils/format';

const TABS = [
  { key: '', label: 'Todos' },
  { key: 'draft', label: 'Borradores' },
  { key: 'published', label: 'Publicados' },
];
const LIMIT = 10;

export default function PostsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;

  const [list, setList] = useState(null);
  const [counts, setCounts] = useState({});
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [current, all, drafts, published] = await Promise.all([
        api.listPosts({ page, limit: LIMIT, status: status || undefined }),
        api.listPosts({ limit: 1 }),
        api.listPosts({ limit: 1, status: 'draft' }),
        api.listPosts({ limit: 1, status: 'published' }),
      ]);
      setList(current);
      setCounts({ '': all.total, draft: drafts.total, published: published.total });
    } catch (err) {
      setError(err.message);
    }
  }, [page, status]);

  useEffect(() => { load(); }, [load]);

  const go = (next) => setParams(Object.fromEntries(Object.entries({ status, page, ...next }).filter(([, v]) => v && v !== 1)));

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api.deletePost(toDelete.id);
      setToDelete(null);
      if (list.posts.length === 1 && page > 1) go({ page: page - 1 });
      else load();
    } catch (err) {
      setError(err.message);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  const totalPages = list ? Math.max(1, Math.ceil(list.total / LIMIT)) : 1;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Posts</h1>
          <p>Borradores y publicados. Solo los publicados llegan al blog cuando generas el sitio.</p>
        </div>
        <Link to="/cms/posts/new" className="btn btn-primary">+ Nuevo post</Link>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={status === t.key}
            className={`tab${status === t.key ? ' active' : ''}`} onClick={() => go({ status: t.key, page: 1 })}>
            {t.label}<span>{counts[t.key] ?? '·'}</span>
          </button>
        ))}
      </div>

      <Alert type="error">{error}</Alert>

      {!list && !error && <Spinner />}
      {list && (
        <div className="card table">
          <div className="table-row table-head">
            <span>Título</span><span>Estado</span><span>Actualizado</span><span style={{ textAlign: 'right' }}>Acciones</span>
          </div>
          {list.posts.length === 0 && (
            <div className="table-empty">
              {status ? 'No hay posts con este estado.' : 'Todavía no hay posts. Crea el primero con “Nuevo post”.'}
            </div>
          )}
          {list.posts.map((post) => (
            <div className="table-row" key={post.id}>
              <div>
                <Link to={`/cms/posts/${post.id}`} className="table-title">{post.title}</Link>
                <div className="table-slug">/{post.slug}</div>
              </div>
              <div><StatusPill status={post.status} /></div>
              <div className="table-date">{formatDateTime(post.updatedAt)}</div>
              <div className="table-actions">
                <Link to={`/cms/posts/${post.id}`} className="btn btn-outline btn-sm">Editar</Link>
                <Button variant="danger" size="sm" onClick={() => setToDelete(post)}>Eliminar</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {list && list.total > LIMIT && (
        <div className="pager">
          <span>Página {page} de {totalPages} · {list.total} posts</span>
          <div>
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => go({ page: page - 1 })}>← Anterior</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => go({ page: page + 1 })}>Siguiente →</Button>
          </div>
        </div>
      )}

      {toDelete && (
        <ConfirmDialog
          title="¿Eliminar este post?"
          message={`“${toDelete.title}” dejará de verse en el CMS. Si ya estaba en el blog, desaparecerá cuando vuelvas a generar el sitio. Sus visitas se conservan en las métricas.`}
          confirmLabel="Eliminar post"
          danger
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
