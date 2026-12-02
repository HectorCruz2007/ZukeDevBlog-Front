import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { Alert, Button, Spinner, StatusPill } from '../../components/ui';
import { formatDateTime } from '../../utils/format';

const POLL_MS = 700;
const STEP_DESC = { done: 'Terminado', running: 'En curso…', pending: 'Pendiente', failed: 'Falló' };

/** Marca de cada línea del registro: error, en curso (la última mientras corre) o terminada. */
function logMark(line, isLast, running) {
  if (line.includes('error')) return ['err', '✕'];
  if (isLast && running) return ['run', '›'];
  return ['ok', '✓'];
}

export default function BuildPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [build, setBuild] = useState(null);
  const [error, setError] = useState('');
  const [retrying, setRetrying] = useState(false);

  // Consulta el estado cada 700 ms mientras la generación sigue en proceso
  useEffect(() => {
    let timer;
    let stopped = false;
    setBuild(null);
    async function poll() {
      try {
        const data = await api.getBuild(id);
        if (stopped) return;
        setBuild(data);
        if (data.status === 'in_progress') timer = setTimeout(poll, POLL_MS);
      } catch (err) {
        if (!stopped) setError(err.status === 404 ? 'Esta generación no existe.' : err.message);
      }
    }
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [id]);

  async function retry() {
    setRetrying(true);
    try {
      const { buildId } = await api.startBuild(build.siteId);
      navigate(`/cms/sitio/builds/${buildId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setRetrying(false);
    }
  }

  if (error) {
    return (
      <div className="center-state">
        <h2>No se pudo cargar la generación</h2>
        <p>{error}</p>
        <Link to="/cms/sitio" className="btn btn-outline">Volver</Link>
      </div>
    );
  }
  if (!build) return <Spinner label="Consultando la generación…" />;

  const done = build.steps.filter((s) => s.status === 'done').length;
  const running = build.steps.some((s) => s.status === 'running') ? 0.5 : 0;
  const isLanding = build.siteId === api.LANDING_SITE;
  const siteLink = isLanding ? '/cms/sitio?sitio=landing' : '/cms/sitio';
  const unit = isLanding ? 'blogs recientes' : 'posts';
  const preview = isLanding ? '/landing-preview/' : '/';
  const progress = build.status === 'ready' ? 100 : Math.round(((done + running) / build.steps.length) * 100);

  return (
    <>
      <div className="crumb"><Link to={siteLink}>Generar sitio · {isLanding ? 'Landing' : 'Blog'}</Link> / <b>Generación #{build.id}</b></div>
      <div className="page-head" style={{ alignItems: 'center' }}>
        <div>
          <h1>Generación #{build.id}</h1>
          <p>{isLanding ? 'Landing' : 'Blog'} · iniciada {formatDateTime(build.startedAt)} · {build.postCount} {unit} · GET /api/v1/builds/{build.id}</p>
        </div>
        <StatusPill status={build.status} />
      </div>

      <div className="gen-grid">
        <section className="card gen-card" style={{ gap: 16 }}>
          <div className={`progress${build.status === 'failed' ? ' failed' : ''}`} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${progress}%` }} />
          </div>
          <ol className="steps">
            {build.steps.map((step, i) => (
              <li key={step.name} className={`step ${step.status}`}>
                <span className="step-badge">{step.status === 'done' ? '✓' : step.status === 'failed' ? '!' : i + 1}</span>
                <div>
                  <div className="step-name">{step.name}</div>
                  <div className="step-desc">{STEP_DESC[step.status]}</div>
                </div>
              </li>
            ))}
          </ol>
          <div className="log" aria-live="polite">
            {build.log.map((line, i) => {
              const [cls, mark] = logMark(line, i === build.log.length - 1, build.status === 'in_progress');
              return <div key={i}><span className={cls}>{mark}</span> {line}</div>;
            })}
          </div>
        </section>

        <section className="card history" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3>Resultado</h3>
          {build.status === 'in_progress' && <Alert type="info">Generando el sitio… esta página se actualiza sola.</Alert>}
          {build.status === 'ready' && build.url && (
            <div className="banner ok">
              <b>Listo</b>
              {isLanding ? 'La landing' : 'El sitio'} se publicó en GitHub Pages con {build.postCount} {unit}. GitHub tarda 1 o 2 minutos en mostrar los cambios.
              <a href={build.url} target="_blank" rel="noreferrer" className="mono" style={{ fontSize: 12 }}>{build.url}</a>
              <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                <a href={build.url} target="_blank" rel="noreferrer" className="btn btn-dark btn-sm">Ver en GitHub Pages ↗</a>
                {build.commitUrl && <a href={build.commitUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">Ver commit ↗</a>}
                {isLanding
                  ? <a href={preview} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">Vista previa local ↗</a>
                  : <Link to={preview} target="_blank" className="btn btn-outline btn-sm">Vista previa local ↗</Link>}
              </div>
            </div>
          )}
          {build.status === 'ready' && !build.url && (
            <div className="banner ok">
              <b>Generación local</b>
              Esta generación no se subió a GitHub Pages, así que solo cambió la vista previa local {isLanding ? 'de la landing' : 'del blog'}.
              {isLanding
                ? <a href={preview} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm" style={{ marginTop: 6 }}>Vista previa local ↗</a>
                : <Link to={preview} target="_blank" className="btn btn-outline btn-sm" style={{ marginTop: 6 }}>Vista previa local ↗</Link>}
            </div>
          )}
          {build.status === 'failed' && (
            <div className="banner bad">
              <b>Fallido</b>
              {build.message}
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <Link to={isLanding ? '/cms/landing' : '/cms/posts'} className="btn btn-outline btn-sm">{isLanding ? 'Ir a la landing' : 'Ir a los posts'}</Link>
                <Button variant="outline" size="sm" onClick={retry} disabled={retrying}>Reintentar</Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
