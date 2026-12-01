import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { Alert, Button, Spinner } from '../../components/ui';
import { formatDate, formatDateTime } from '../../utils/format';

const RANGES = [7, 14, 30];
const BLOCK_LABELS = { heading: 'Subtítulo', paragraph: 'Párrafo', image: 'Imagen', quote: 'Cita', list: 'Lista', code: 'Código', divider: 'Separador' };
const num = new Intl.NumberFormat('es');
const dayFmt = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayLongFmt = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const longDay = (iso) => { const s = dayLongFmt.format(new Date(iso)); return s[0].toUpperCase() + s.slice(1); };

/** Ancho real de un elemento (para que la gráfica se adapte al espacio). */
function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const obs = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, width];
}

/** Máximo del eje Y: 4 marcas con pasos redondos y enteros (1, 2, 5, 10, 20, 50…). */
function niceMax(value) {
  const raw = Math.max(value, 1) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((n) => n >= raw));
  return step * 4;
}

function Kpi({ label, value, detail, change }) {
  return (
    <div className="card kpi">
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      <span className="kpi-detail">
        {change != null && (
          <b className={change >= 0 ? 'up' : 'down'}>{change >= 0 ? '▲' : '▼'} {Math.abs(change)}%</b>
        )}
        {detail}
      </span>
    </div>
  );
}

/** Columnas de visitas por día, con tooltip al pasar el mouse y valor del día más alto. */
function ViewsChart({ days }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const H = 240, top = 16, bottom = 28, left = 36;
  const plotW = Math.max(0, width - left - 8);
  const plotH = H - top - bottom;
  const max = niceMax(Math.max(...days.map((d) => d.views), 1));
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const slot = days.length ? plotW / days.length : 0;
  const barW = Math.min(24, Math.max(4, slot - 2)); // máximo 24 px, con aire entre columnas
  const y = (v) => top + plotH - (v / max) * plotH;
  const peak = days.reduce((best, d, i) => (d.views > (days[best]?.views ?? -1) ? i : best), 0);
  const labelEvery = Math.ceil(days.length / 7);

  // Columna con la punta redondeada (4 px) y la base recta
  const barPath = (x, v) => {
    const h = Math.max((v / max) * plotH, v > 0 ? 2 : 0);
    if (h === 0) return '';
    const r = Math.min(4, h, barW / 2);
    const yTop = top + plotH - h, yBase = top + plotH;
    return `M${x},${yBase} V${yTop + r} Q${x},${yTop} ${x + r},${yTop} H${x + barW - r} Q${x + barW},${yTop} ${x + barW},${yTop + r} V${yBase} Z`;
  };

  return (
    <div className="chart" ref={ref}>
      {width > 0 && (
        <svg width={width} height={H} role="img" aria-label="Visitas por día">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={width - 8} y1={y(t)} y2={y(t)} className="grid" />
              <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="tick">{num.format(t)}</text>
            </g>
          ))}
          {days.map((d, i) => {
            const x = left + i * slot + (slot - barW) / 2;
            return (
              <g key={d.date}>
                {/* zona de hover más grande que la columna */}
                <rect x={left + i * slot} y={top} width={slot} height={plotH} fill="transparent"
                  onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
                <path d={barPath(x, d.views)} className={`bar${hover === i ? ' active' : ''}${hover != null && hover !== i ? ' dim' : ''}`} pointerEvents="none" />
                {i === peak && d.views > 0 && hover == null && (
                  <text x={x + barW / 2} y={y(d.views) - 6} textAnchor="middle" className="value">{num.format(d.views)}</text>
                )}
                {(i % labelEvery === 0 || i === days.length - 1) && (
                  <text x={left + i * slot + slot / 2} y={H - 8} textAnchor="middle" className="tick">{dayFmt.format(new Date(d.date))}</text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {hover != null && (
        <div className="tooltip" style={{ left: Math.min(Math.max(left + hover * slot + slot / 2, 80), width - 80), top: y(days[hover].views) - 8 }}>
          <span>{longDay(days[hover].date)}</span>
          <b>{num.format(days[hover].views)} {days[hover].views === 1 ? 'visita' : 'visitas'}</b>
        </div>
      )}
    </div>
  );
}

function BarList({ rows, max }) {
  return (
    <ul className="barlist">
      {rows.map((r) => (
        <li key={r.key}>
          <span className="barlist-label">{r.label}</span>
          <span className="barlist-track">
            <i style={{ width: `${max ? (r.value / max) * 100 : 0}%` }} />
          </span>
          <span className="barlist-value">{num.format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function MetricsPage() {
  const [days, setDays] = useState(14);
  const [m, setM] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showTable, setShowTable] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setM(await api.getMetrics(days));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => { load(); }, [load]);

  if (!m) return error ? <Alert type="error">{error}</Alert> : <Spinner label="Calculando métricas…" />;

  const v = m.views;
  const change = v.previousPeriod > 0 ? Math.round(((v.period - v.previousPeriod) / v.previousPeriod) * 100) : null;
  const topMax = Math.max(...m.topPosts.map((p) => p.views), 0);
  const typeRows = Object.entries(m.content.byType).map(([key, value]) => ({ key, label: BLOCK_LABELS[key] || key, value }));
  const typeMax = Math.max(...typeRows.map((r) => r.value), 0);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Métricas</h1>
          <p>Visitas del blog, contenido del CMS y generaciones del sitio.</p>
        </div>
        <div className="metrics-filters">
          <div className="segmented" role="group" aria-label="Periodo">
            {RANGES.map((r) => (
              <button key={r} type="button" className={days === r ? 'on' : ''} onClick={() => setDays(r)}>{r} días</button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>{loading ? 'Actualizando…' : 'Actualizar'}</Button>
        </div>
      </div>

      <Alert type="error">{error}</Alert>

      <section className="kpis" aria-label="Indicadores">
        <Kpi label={`Visitas · últimos ${v.periodDays} días`} value={num.format(v.period)} change={change}
          detail={change == null ? 'Sin datos del periodo anterior' : `vs. ${num.format(v.previousPeriod)} el periodo anterior`} />
        <Kpi label="Visitas totales" value={num.format(v.total)} detail="Desde que se encendió la API" />
        <Kpi label="Posts publicados" value={num.format(m.posts.published)} detail={`${num.format(m.posts.drafts)} borradores · ${num.format(m.posts.total)} en total`} />
        <Kpi label="Generaciones exitosas" value={num.format(m.builds.ready)}
          detail={`${num.format(m.builds.failed)} fallidas · última ${m.builds.lastReadyAt ? formatDate(m.builds.lastReadyAt) : '—'}`} />
      </section>

      <section className="card metrics-card">
        <div className="metrics-card-head">
          <div>
            <h3>Visitas por día</h3>
            <p className="hint">Una visita por post y por sesión del navegador</p>
          </div>
          <button type="button" className="link-btn" onClick={() => setShowTable((s) => !s)}>
            {showTable ? 'Ver gráfica' : 'Ver como tabla'}
          </button>
        </div>
        {showTable ? (
          <table className="data-table">
            <thead><tr><th>Día</th><th>Visitas</th></tr></thead>
            <tbody>
              {[...v.byDay].reverse().map((d) => (
                <tr key={d.date}><td>{longDay(d.date)}</td><td>{num.format(d.views)}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <ViewsChart days={v.byDay} />
        )}
      </section>

      <div className="metrics-grid">
        <section className="card metrics-card">
          <div className="metrics-card-head"><h3>Posts más vistos</h3></div>
          {m.topPosts.length === 0 ? (
            <p className="muted">Todavía no hay visitas. Se cuentan cuando alguien abre un post en el blog.</p>
          ) : (
            <ol className="top-posts">
              {m.topPosts.map((p, i) => (
                <li key={p.slug}>
                  <span className="rank">{i + 1}</span>
                  <div className="top-post-main">
                    {p.postId ? <Link to={`/cms/posts/${p.postId}`}>{p.title}</Link> : <span>{p.title} <small>(eliminado)</small></span>}
                    <span className="barlist-track"><i style={{ width: `${(p.views / topMax) * 100}%` }} /></span>
                  </div>
                  <span className="barlist-value">{num.format(p.views)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card metrics-card">
          <div className="metrics-card-head">
            <h3>Contenido</h3>
          </div>
          <div className="content-stats">
            <div><b>{num.format(m.content.words)}</b><span>palabras</span></div>
            <div><b>{num.format(m.content.blocks)}</b><span>bloques</span></div>
            <div><b>{num.format(m.content.avgBlocksPerPost)}</b><span>bloques por post</span></div>
          </div>
          <h4 className="sub-head">Bloques por tipo</h4>
          <BarList rows={typeRows} max={typeMax} />
        </section>
      </div>

      <p className="hint">Actualizado {formatDateTime(m.generatedAt)} · Solo se cuentan las visitas a la vista previa local del blog; las de GitHub Pages no se registran.</p>
    </>
  );
}
