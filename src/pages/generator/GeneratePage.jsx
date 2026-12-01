import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { Alert, Button, Spinner, StatusPill } from '../../components/ui';
import { formatDate, formatDateTime } from '../../utils/format';

export default function GeneratePage() {
  const navigate = useNavigate();
  const startNotice = useLocation().state?.notice; // aviso que deja el editor si no pudo iniciar la generación
  const [stats, setStats] = useState(null);
  const [builds, setBuilds] = useState([]);
  const [site, setSite] = useState(null);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    Promise.all([api.listPosts({ limit: 1, status: 'published' }), api.listPosts({ limit: 1, status: 'draft' }), api.listBuilds(), api.getSite()])
      .then(([published, drafts, history, siteInfo]) => {
        setStats({ published: published.total, drafts: drafts.total });
        setBuilds(history);
        setSite(siteInfo);
      })
      .catch((err) => setError(err.message));
  }, []);

  async function generate() {
    setStarting(true);
    setError('');
    try {
      const { buildId } = await api.startBuild();
      navigate(`/cms/sitio/builds/${buildId}`);
    } catch (err) {
      setError(err.message);
      setStarting(false);
    }
  }

  const lastReady = builds.find((b) => b.status === 'ready' && b.url); // las generaciones fallidas o sin enlace no cuentan
  const running = builds.find((b) => b.status === 'in_progress');

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Generar sitio</h1>
          <p>Crea las páginas HTML del blog con los posts publicados y las sube a GitHub Pages.</p>
        </div>
      </div>

      <Alert type="info">{startNotice}</Alert>
      <Alert type="error">{error}</Alert>
      {!stats && !error && <Spinner />}

      {stats && (
        <div className="gen-grid">
          <section className="card gen-card">
            <span className="kicker">Sitio · GitHub Pages</span>
            <h2>Esto se va a publicar</h2>
            {site?.configured && (
              <p className="gen-dest">
                Destino: <a href={site.url} target="_blank" rel="noreferrer" className="mono">{site.url}</a>
                <span> · repo {site.repo}, rama {site.branch}</span>
              </p>
            )}
            <div className="stats">
              <div className="stat"><div className="stat-value">{stats.published}</div><div className="stat-label">Posts publicados<br />se incluyen</div></div>
              <div className="stat"><div className="stat-value dim">{stats.drafts}</div><div className="stat-label">Borradores<br />no se incluyen</div></div>
              <div className="stat">
                <div className="stat-value small">{lastReady ? formatDate(lastReady.finishedAt) : '—'}</div>
                <div className="stat-label">Última generación<br />exitosa</div>
              </div>
            </div>
            {site && !site.configured && (
              <Alert type="error">
                GitHub Pages no está configurado. Agrega <b>GITHUB_PAGES_TOKEN</b> y <b>GITHUB_PAGES_REPO</b> al archivo <b>.env</b> de la API
                y reiníciala (los pasos están en el README de ZukeDevBlog-API). Mientras tanto, las páginas se generan en la carpeta
                site/ pero no se publican.
              </Alert>
            )}
            {stats.published === 0 ? (
              <Alert type="error">No hay posts publicados. Publica al menos uno antes de generar el sitio.</Alert>
            ) : running ? (
              <Alert type="info">
                La generación #{running.id} sigue en proceso. <Link to={`/cms/sitio/builds/${running.id}`}><u>Ver su avance</u></Link>
              </Alert>
            ) : (
              <Alert type="info">La generación tarda unos segundos. GitHub Pages tarda 1 o 2 minutos más en mostrar los cambios.</Alert>
            )}
            <div className="gen-actions">
              <Button onClick={generate} disabled={starting || Boolean(running)} style={{ height: 50, padding: '0 28px', fontSize: 15 }}>
                {starting ? 'Iniciando…' : 'Generar sitio'}
              </Button>
              <span className="mono">POST /api/v1/builds</span>
            </div>
          </section>

          <section className="card history">
            <h3>Generaciones anteriores</h3>
            {builds.length === 0 && <p className="muted">Todavía no se ha generado el sitio.</p>}
            {builds.slice(0, 8).map((b) => (
              <Link to={`/cms/sitio/builds/${b.id}`} className="history-row" key={b.id}>
                <div>
                  <div className="history-id">#{b.id}</div>
                  <div className="history-when">{formatDateTime(b.startedAt)} · {b.postCount} posts</div>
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
