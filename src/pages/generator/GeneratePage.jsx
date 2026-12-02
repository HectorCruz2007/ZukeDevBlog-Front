import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { Alert, Button, Spinner, StatusPill } from '../../components/ui';
import { formatDate, formatDateTime } from '../../utils/format';

const SITES = {
  blog: { id: api.BLOG_SITE, label: 'Blog', button: 'Generar blog', intro: 'Crea las páginas HTML del blog con los posts publicados y las sube a GitHub Pages.' },
  landing: { id: api.LANDING_SITE, label: 'Landing', button: 'Generar landing', intro: 'Crea la página de la landing con su contenido y los últimos posts del blog, y la sube a su propio repositorio en GitHub Pages.' },
};

export default function GeneratePage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const startNotice = useLocation().state?.notice; // aviso que deja el editor si no pudo iniciar la generación
  const siteKey = params.get('sitio') === 'landing' ? 'landing' : 'blog';
  const target = SITES[siteKey];

  const [stats, setStats] = useState(null);
  const [builds, setBuilds] = useState([]);
  const [site, setSite] = useState(null);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let stopped = false;
    setStats(null);
    setError('');
    const common = [api.listBuilds(target.id), api.getSite(target.id)];
    const specific = siteKey === 'landing'
      ? [api.getLanding(), api.listPublicPosts(1, 4)]
      : [api.listPosts({ limit: 1, status: 'published' }), api.listPosts({ limit: 1, status: 'draft' })];
    Promise.all([...common, ...specific])
      .then(([history, siteInfo, a, b]) => {
        if (stopped) return;
        setBuilds(history);
        setSite(siteInfo);
        setStats(siteKey === 'landing'
          ? { projects: a.projects.length, skills: a.skills.length, recent: b.posts.length }
          : { published: a.total, drafts: b.total });
      })
      .catch((err) => !stopped && setError(err.message));
    return () => { stopped = true; };
  }, [siteKey, target.id]);

  async function generate() {
    setStarting(true);
    setError('');
    try {
      const { buildId } = await api.startBuild(target.id);
      navigate(`/cms/sitio/builds/${buildId}`);
    } catch (err) {
      setError(err.message);
      setStarting(false);
    }
  }

  const lastReady = builds.find((b) => b.status === 'ready' && b.url); // las generaciones fallidas o sin enlace no cuentan
  const running = builds.find((b) => b.status === 'in_progress');
  const noPosts = siteKey === 'blog' && stats && stats.published === 0;
  const envNames = siteKey === 'landing'
    ? <><b>GITHUB_PAGES_TOKEN</b> y <b>GITHUB_LANDING_REPO</b></>
    : <><b>GITHUB_PAGES_TOKEN</b> y <b>GITHUB_PAGES_REPO</b></>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Generar sitio</h1>
          <p>{target.intro}</p>
        </div>
      </div>

      <div className="tabs site-tabs" role="tablist" aria-label="Sitio que se genera">
        {Object.entries(SITES).map(([key, item]) => (
          <button key={key} type="button" role="tab" aria-selected={siteKey === key}
            className={`tab${siteKey === key ? ' active' : ''}`}
            onClick={() => setParams(key === 'blog' ? {} : { sitio: key })}>
            {item.label}
          </button>
        ))}
      </div>

      <Alert type="info">{startNotice}</Alert>
      <Alert type="error">{error}</Alert>
      {!stats && !error && <Spinner />}

      {stats && (
        <div className="gen-grid">
          <section className="card gen-card">
            <span className="kicker">{target.label} · GitHub Pages</span>
            <h2>Esto se va a publicar</h2>
            {site?.configured && (
              <p className="gen-dest">
                Destino: <a href={site.url} target="_blank" rel="noreferrer" className="mono">{site.url}</a>
                <span> · repo {site.repo}, rama {site.branch}</span>
              </p>
            )}
            <div className="stats">
              {siteKey === 'blog' ? (
                <>
                  <div className="stat"><div className="stat-value">{stats.published}</div><div className="stat-label">Posts publicados<br />se incluyen</div></div>
                  <div className="stat"><div className="stat-value dim">{stats.drafts}</div><div className="stat-label">Borradores<br />no se incluyen</div></div>
                </>
              ) : (
                <>
                  <div className="stat"><div className="stat-value">{stats.recent}</div><div className="stat-label">Blogs recientes<br />del blog publicado</div></div>
                  <div className="stat"><div className="stat-value">{stats.projects}<span className="stat-sep"> · </span>{stats.skills}</div><div className="stat-label">Proyectos · habilidades<br /><Link to="/cms/landing"><u>Editar la landing</u></Link></div></div>
                </>
              )}
              <div className="stat">
                <div className="stat-value small">{lastReady ? formatDate(lastReady.finishedAt) : '—'}</div>
                <div className="stat-label">Última generación<br />exitosa</div>
              </div>
            </div>
            {site && !site.configured && (
              <Alert type="error">
                GitHub Pages no está configurado para {target.label.toLowerCase()}. Agrega {envNames} al archivo <b>.env</b> de la API
                y reiníciala (los pasos están en el README de ZukeDevBlog-API). Mientras tanto, las páginas se generan en la carpeta
                {siteKey === 'landing' ? ' site_landing/' : ' site/'} pero no se publican.
              </Alert>
            )}
            {noPosts ? (
              <Alert type="error">No hay posts publicados. Publica al menos uno antes de generar el sitio.</Alert>
            ) : running ? (
              <Alert type="info">
                La generación #{running.id} sigue en proceso. <Link to={`/cms/sitio/builds/${running.id}`}><u>Ver su avance</u></Link>
              </Alert>
            ) : siteKey === 'landing' && stats.recent === 0 ? (
              <Alert type="info">El blog todavía no se ha generado, así que la sección Blogs recientes quedará vacía. Genera primero el blog si quieres que aparezcan.</Alert>
            ) : siteKey === 'landing' ? (
              <Alert type="info">Si acabas de publicar posts nuevos, genera primero el blog: la landing muestra los del blog ya publicado. GitHub Pages tarda 1 o 2 minutos en mostrar los cambios.</Alert>
            ) : (
              <Alert type="info">La generación tarda unos segundos. GitHub Pages tarda 1 o 2 minutos más en mostrar los cambios.</Alert>
            )}
            <div className="gen-actions">
              <Button onClick={generate} disabled={starting || Boolean(running) || noPosts} style={{ height: 50, padding: '0 28px', fontSize: 15 }}>
                {starting ? 'Iniciando…' : target.button}
              </Button>
              <span className="mono">POST /api/v1/builds · siteId {target.id}</span>
            </div>
          </section>

          <section className="card history">
            <h3>Generaciones anteriores</h3>
            {builds.length === 0 && <p className="muted">Todavía no se ha generado {siteKey === 'landing' ? 'la landing' : 'el sitio'}.</p>}
            {builds.slice(0, 8).map((b) => (
              <Link to={`/cms/sitio/builds/${b.id}`} className="history-row" key={b.id}>
                <div>
                  <div className="history-id">#{b.id}</div>
                  <div className="history-when">{formatDateTime(b.startedAt)} · {b.postCount} {siteKey === 'landing' ? 'blogs' : 'posts'}</div>
                </div>
                <StatusPill status={b.status} />
              </Link>
            ))}
          </section>
        </div>
      )}
    </>
  );
}
