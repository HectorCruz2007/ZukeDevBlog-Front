import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { ImageInput } from '../../components/editor/inputs';
import { Alert, Button, Spinner } from '../../components/ui';
import { formatDateTime } from '../../utils/format';

const TABS = [
  { id: 'perfil', label: 'Perfil y hero' },
  { id: 'proyectos', label: 'Proyectos' },
  { id: 'habilidades', label: 'Habilidades' },
  { id: 'redes', label: 'Redes' },
];

// Qué pestaña contiene cada campo (para marcar donde hay errores)
const TAB_OF = { projects: 'proyectos', projectsUrl: 'proyectos', skills: 'habilidades', networks: 'redes' };
const tabOf = (path) => TAB_OF[path.split('.')[0]] || 'perfil';

const KINDS = [
  { id: 'url', label: 'Enlace', hint: 'Dirección completa, por ejemplo https://github.com/usuario' },
  { id: 'email', label: 'Correo', hint: 'Dirección de correo: al hacer clic abre el programa de correo' },
  { id: 'copy', label: 'Copiar texto', hint: 'Al hacer clic copia el texto (por ejemplo tu usuario de Discord)' },
];

const LIMITS = { headerLinks: 6, projects: 12, skills: 12, networks: 12 };

let keyCounter = 0;
const withKey = (item) => ({ ...item, _key: `k${++keyCounter}` });

/** Prepara lo que llegó de la API para editarlo: textos vacíos en lugar de null y una llave por elemento. */
function toForm(landing) {
  const { updatedAt, ...rest } = landing;
  return {
    ...rest,
    projectsUrl: rest.projectsUrl || '',
    headerLinks: rest.headerLinks.map(withKey),
    projects: rest.projects.map((p) => withKey({ ...p, image: p.image || '', url: p.url || '' })),
    skills: rest.skills.map((s) => withKey({ ...s, image: s.image || '' })),
    networks: rest.networks.map(withKey),
  };
}

const strip = ({ _key, ...rest }) => rest;
const orNull = (value) => (value && value.trim() ? value.trim() : null);

/** Lo contrario de toForm: quita las llaves y manda null en lo opcional que quedó vacío. */
function toBody(form) {
  return {
    ...form,
    projectsUrl: orNull(form.projectsUrl),
    headerLinks: form.headerLinks.map(strip),
    projects: form.projects.map((p) => ({ ...strip(p), image: orNull(p.image), url: orNull(p.url) })),
    skills: form.skills.map((s) => ({ ...strip(s), image: orNull(s.image) })),
    networks: form.networks.map(strip),
  };
}

export default function LandingPage() {
  const [form, setForm] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [technologies, setTechnologies] = useState([]);
  const [tab, setTab] = useState('perfil');
  const [errors, setErrors] = useState(new Set());
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.getLanding(), api.listTechnologies()])
      .then(([landing, techs]) => {
        setForm(toForm(landing));
        setUpdatedAt(landing.updatedAt);
        setTechnologies(techs);
      })
      .catch((err) => setLoadError(err.message));
  }, []);

  // Avisa si se intenta cerrar la pestaña con cambios sin guardar
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const errorTabs = useMemo(() => new Set([...errors].map(tabOf)), [errors]);

  /** Cambia el formulario: change((draft) => { draft.hero.title = '…'; }) */
  function change(fn) {
    setForm((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    setDirty(true);
    setSaved(false);
  }

  async function save() {
    setBusy(true);
    setError('');
    setErrors(new Set());
    try {
      const landing = await api.saveLanding(toBody(form));
      setForm(toForm(landing));
      setUpdatedAt(landing.updatedAt);
      setDirty(false);
      setSaved(true);
    } catch (err) {
      setError(err.status === 400 ? 'Revisa los campos marcados en rojo: no se guardó nada.' : err.message);
      const fields = new Set(err.fields || []);
      setErrors(fields);
      const first = [...fields][0];
      if (first && ![...fields].some((f) => tabOf(f) === tab)) setTab(tabOf(first)); // salta a la pestaña con errores
    } finally {
      setBusy(false);
    }
  }

  if (loadError) {
    return (
      <div className="center-state">
        <h2>No se pudo cargar la landing</h2>
        <p>{loadError}</p>
      </div>
    );
  }
  if (!form) return <Spinner label="Cargando la landing…" />;

  const ctx = { form, change, errors, technologies };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Landing</h1>
          <p>
            El portafolio de ZukeDev. Lo que cambies aquí se publica en su propio repositorio al generarla.
            {updatedAt && <> Guardada {formatDateTime(updatedAt)}.</>}
          </p>
        </div>
        <div className="landing-actions">
          <a href="/landing-preview/" target="_blank" rel="noreferrer" className="btn btn-outline">Vista previa ↗</a>
          <Link
            to="/cms/sitio?sitio=landing"
            className={`btn btn-outline${dirty ? ' disabled' : ''}`}
            aria-disabled={dirty}
            title={dirty ? 'Guarda los cambios antes de generarla' : undefined}
            onClick={(e) => dirty && e.preventDefault()}
          >
            Generar landing
          </Link>
          <Button onClick={save} disabled={busy || !dirty}>{busy ? 'Guardando…' : 'Guardar cambios'}</Button>
        </div>
      </div>

      <Alert type="ok">{saved && 'Cambios guardados. Para que se vean en GitHub Pages, genera la landing.'}</Alert>
      <Alert type="error">{error}</Alert>
      {dirty && !error && <Alert type="info">Hay cambios sin guardar.</Alert>}
      <Alert type="info">
        La sección Blogs recientes no se edita aquí: muestra sola los 4 últimos posts del blog ya publicado, con su portada,
        título, resumen y fecha.
      </Alert>

      <div className="tabs" role="tablist" aria-label="Secciones de la landing">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id}
            className={`tab${tab === t.id ? ' active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
            {errorTabs.has(t.id) && <b className="tab-error" aria-label="con errores">!</b>}
          </button>
        ))}
      </div>

      {tab === 'perfil' && <ProfileTab {...ctx} />}
      {tab === 'proyectos' && <ProjectsTab {...ctx} />}
      {tab === 'habilidades' && <SkillsTab {...ctx} />}
      {tab === 'redes' && <NetworksTab {...ctx} />}
    </>
  );
}

// ---------- Piezas de formulario ----------

/** Etiqueta + campo. Con `composite` (imagen, botones) la etiqueta agrupa en lugar de envolver un solo campo. */
function Field({ label, path, errors, hint, children, composite }) {
  const bad = path && errors.has(path);
  const body = <><span className="label">{label}</span>{children}</>;
  return (
    <div className="field">
      {composite
        ? <div role="group" aria-label={label} className="field-body">{body}</div>
        : <label className="field-body">{body}</label>}
      {hint && !bad && <p className="hint">{hint}</p>}
      {bad && <p className="field-error">Revisa este campo: es obligatorio o no tiene el formato correcto.</p>}
    </div>
  );
}

function Text({ value, onChange, path, errors, textarea, max, ...props }) {
  const Tag = textarea ? 'textarea' : 'input';
  return (
    <Tag className={`${textarea ? 'textarea' : 'input'}${errors.has(path) ? ' has-error' : ''}`} value={value ?? ''}
      rows={textarea ? 4 : undefined} maxLength={max} onChange={(e) => onChange(e.target.value)} {...props} />
  );
}

/** Subir, bajar y quitar un elemento de una lista. */
function ItemActions({ index, count, onMove, onRemove }) {
  return (
    <div className="item-actions">
      <Button variant="outline" size="sm" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Subir">↑</Button>
      <Button variant="outline" size="sm" disabled={index === count - 1} onClick={() => onMove(1)} aria-label="Bajar">↓</Button>
      <Button variant="danger" size="sm" onClick={onRemove}>Quitar</Button>
    </div>
  );
}

function moveItem(list, index, delta) {
  const target = index + delta;
  if (target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]];
}

function AddButton({ label, count, limit, onClick }) {
  return (
    <div className="add-row">
      <Button variant="outline" onClick={onClick} disabled={count >= limit}>{label}</Button>
      <span className="hint">{count} de {limit}</span>
    </div>
  );
}

// ---------- Perfil y hero ----------

function ProfileTab({ form, change, errors }) {
  const hero = form.hero;
  return (
    <div className="landing-stack">
      <section className="card landing-card">
        <h3>Página y encabezado</h3>
        <div className="two-col">
          <Field label="Título de la pestaña del navegador" path="pageTitle" errors={errors}>
            <Text value={form.pageTitle} path="pageTitle" errors={errors} max={120}
              onChange={(v) => change((d) => { d.pageTitle = v; })} />
          </Field>
          <Field label="Nombre junto al logo" path="brand.name" errors={errors}>
            <Text value={form.brand.name} path="brand.name" errors={errors} max={80}
              onChange={(v) => change((d) => { d.brand.name = v; })} />
          </Field>
        </div>
        <Field composite label="Logo" path="brand.logo" errors={errors}>
          <ImageInput compact label="logo" value={form.brand.logo} onChange={(v) => change((d) => { d.brand.logo = v; })} />
        </Field>
      </section>

      <section className="card landing-card">
        <h3>Enlaces del encabezado</h3>
        <p className="hint">Los que aparecen a la derecha del menú (por ejemplo YouTube, Steam o GitHub).</p>
        {form.headerLinks.map((link, i) => (
          <div className="item-row" key={link._key}>
            <Field label="Texto" path={`headerLinks.${i}.label`} errors={errors}>
              <Text value={link.label} path={`headerLinks.${i}.label`} errors={errors} max={80}
                onChange={(v) => change((d) => { d.headerLinks[i].label = v; })} />
            </Field>
            <Field label="Dirección" path={`headerLinks.${i}.url`} errors={errors}>
              <Text value={link.url} path={`headerLinks.${i}.url`} errors={errors} placeholder="https://"
                onChange={(v) => change((d) => { d.headerLinks[i].url = v; })} />
            </Field>
            <ItemActions index={i} count={form.headerLinks.length}
              onMove={(delta) => change((d) => moveItem(d.headerLinks, i, delta))}
              onRemove={() => change((d) => { d.headerLinks.splice(i, 1); })} />
          </div>
        ))}
        <AddButton label="Agregar enlace" count={form.headerLinks.length} limit={LIMITS.headerLinks}
          onClick={() => change((d) => { d.headerLinks.push(withKey({ label: '', url: '' })); })} />
      </section>

      <section className="card landing-card">
        <h3>Hero (lo primero que se ve)</h3>
        <div className="two-col">
          <Field composite label="Foto de perfil" path="hero.avatar" errors={errors}>
            <ImageInput compact label="foto de perfil" value={hero.avatar} onChange={(v) => change((d) => { d.hero.avatar = v; })} />
          </Field>
          <Field composite label="Imagen del personaje (derecha)" path="hero.image" errors={errors}>
            <ImageInput compact label="personaje" value={hero.image} onChange={(v) => change((d) => { d.hero.image = v; })} />
          </Field>
        </div>
        <Field label="Saludo" path="hero.title" errors={errors}>
          <Text value={hero.title} path="hero.title" errors={errors} max={120}
            onChange={(v) => change((d) => { d.hero.title = v; })} />
        </Field>
        <Field label="Descripción" path="hero.description" errors={errors} hint="Hasta 300 caracteres.">
          <Text textarea value={hero.description} path="hero.description" errors={errors} max={300}
            onChange={(v) => change((d) => { d.hero.description = v; })} />
        </Field>
        <div className="two-col">
          <Field label="Texto del botón de GitHub" path="hero.githubLabel" errors={errors}>
            <Text value={hero.githubLabel} path="hero.githubLabel" errors={errors} max={80}
              onChange={(v) => change((d) => { d.hero.githubLabel = v; })} />
          </Field>
          <Field label="Dirección del botón de GitHub" path="hero.githubUrl" errors={errors}>
            <Text value={hero.githubUrl} path="hero.githubUrl" errors={errors} placeholder="https://github.com/usuario"
              onChange={(v) => change((d) => { d.hero.githubUrl = v; })} />
          </Field>
        </div>
        <Field label="Texto del enlace a contacto" path="hero.contactLabel" errors={errors}
          hint="El botón Blog del hero lleva solo al blog publicado.">
          <Text value={hero.contactLabel} path="hero.contactLabel" errors={errors} max={80}
            onChange={(v) => change((d) => { d.hero.contactLabel = v; })} />
        </Field>
      </section>
    </div>
  );
}

// ---------- Proyectos ----------

function ProjectsTab({ form, change, errors, technologies }) {
  return (
    <div className="landing-stack">
      <section className="card landing-card">
        <Field label="Enlace de “Ver todos los proyectos”" path="projectsUrl" errors={errors}
          hint="Si lo dejas vacío, ese enlace no se muestra.">
          <Text value={form.projectsUrl} path="projectsUrl" errors={errors} placeholder="https://"
            onChange={(v) => change((d) => { d.projectsUrl = v; })} />
        </Field>
      </section>

      {form.projects.map((project, i) => {
        const p = `projects.${i}`;
        return (
          <section className="card landing-card" key={project._key}>
            <div className="item-head">
              <h3>Proyecto {i + 1}</h3>
              <ItemActions index={i} count={form.projects.length}
                onMove={(delta) => change((d) => moveItem(d.projects, i, delta))}
                onRemove={() => change((d) => { d.projects.splice(i, 1); })} />
            </div>
            <div className="two-col">
              <Field label="Nombre" path={`${p}.title`} errors={errors}>
                <Text value={project.title} path={`${p}.title`} errors={errors} max={80}
                  onChange={(v) => change((d) => { d.projects[i].title = v; })} />
              </Field>
              <Field label="Enlace del proyecto (opcional)" path={`${p}.url`} errors={errors}>
                <Text value={project.url} path={`${p}.url`} errors={errors} placeholder="https://"
                  onChange={(v) => change((d) => { d.projects[i].url = v; })} />
              </Field>
            </div>
            <Field label="Descripción" path={`${p}.description`} errors={errors} hint="Hasta 600 caracteres.">
              <Text textarea value={project.description} path={`${p}.description`} errors={errors} max={600}
                onChange={(v) => change((d) => { d.projects[i].description = v; })} />
            </Field>
            <Field composite label="Imagen" path={`${p}.image`} errors={errors}>
              <ImageInput compact label={`imagen del proyecto ${i + 1}`} value={project.image}
                onChange={(v) => change((d) => { d.projects[i].image = v; })} />
            </Field>
            <Field composite label="Tecnologías" path={`${p}.technologies`} errors={errors} hint="Elige las que usa el proyecto (máximo 8).">
              <div className="chips">
                {technologies.map((tech) => {
                  const on = project.technologies.includes(tech.id);
                  return (
                    <button key={tech.id} type="button" className={`chip${on ? ' on' : ''}`} aria-pressed={on}
                      onClick={() => change((d) => {
                        const list = d.projects[i].technologies;
                        if (on) list.splice(list.indexOf(tech.id), 1);
                        else if (list.length < 8) list.push(tech.id);
                      })}>
                      <img src={tech.icon} alt="" />
                      {tech.label}
                    </button>
                  );
                })}
              </div>
            </Field>
          </section>
        );
      })}
      <AddButton label="Agregar proyecto" count={form.projects.length} limit={LIMITS.projects}
        onClick={() => change((d) => { d.projects.push(withKey({ title: '', description: '', image: '', technologies: [], url: '' })); })} />
    </div>
  );
}

// ---------- Habilidades ----------

function SkillsTab({ form, change, errors }) {
  return (
    <div className="landing-stack">
      {form.skills.map((skill, i) => {
        const p = `skills.${i}`;
        return (
          <section className="card landing-card" key={skill._key}>
            <div className="item-head">
              <h3>Habilidad {i + 1}</h3>
              <ItemActions index={i} count={form.skills.length}
                onMove={(delta) => change((d) => moveItem(d.skills, i, delta))}
                onRemove={() => change((d) => { d.skills.splice(i, 1); })} />
            </div>
            <Field label="Nombre" path={`${p}.name`} errors={errors}>
              <Text value={skill.name} path={`${p}.name`} errors={errors} max={80}
                onChange={(v) => change((d) => { d.skills[i].name = v; })} />
            </Field>
            <Field label="Descripción" path={`${p}.description`} errors={errors} hint="Hasta 900 caracteres.">
              <Text textarea value={skill.description} path={`${p}.description`} errors={errors} max={900}
                onChange={(v) => change((d) => { d.skills[i].description = v; })} />
            </Field>
            <Field composite label="Imagen" path={`${p}.image`} errors={errors}>
              <ImageInput compact label={`imagen de ${skill.name || 'la habilidad'}`} value={skill.image}
                onChange={(v) => change((d) => { d.skills[i].image = v; })} />
            </Field>
          </section>
        );
      })}
      <AddButton label="Agregar habilidad" count={form.skills.length} limit={LIMITS.skills}
        onClick={() => change((d) => { d.skills.push(withKey({ name: '', description: '', image: '' })); })} />
    </div>
  );
}

// ---------- Redes ----------

function NetworksTab({ form, change, errors }) {
  return (
    <div className="landing-stack">
      <section className="card landing-card">
        <h3>Enlaces del pie de página (Redes)</h3>
        <p className="hint">Se muestran de dos en dos, en columnas, en el orden de esta lista.</p>
        {form.networks.map((network, i) => {
          const p = `networks.${i}`;
          const kind = KINDS.find((k) => k.id === network.kind) || KINDS[0];
          return (
            <div className="item-row network-row" key={network._key}>
              <Field label="Texto" path={`${p}.label`} errors={errors}>
                <Text value={network.label} path={`${p}.label`} errors={errors} max={80}
                  onChange={(v) => change((d) => { d.networks[i].label = v; })} />
              </Field>
              <Field label="Tipo" path={`${p}.kind`} errors={errors}>
                <select className="select" value={network.kind}
                  onChange={(e) => change((d) => { d.networks[i].kind = e.target.value; })}>
                  {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                </select>
              </Field>
              <Field label="Valor" path={`${p}.value`} errors={errors} hint={kind.hint}>
                <Text value={network.value} path={`${p}.value`} errors={errors} max={200}
                  placeholder={network.kind === 'url' ? 'https://' : network.kind === 'email' ? 'correo@ejemplo.com' : 'usuario'}
                  onChange={(v) => change((d) => { d.networks[i].value = v; })} />
              </Field>
              <ItemActions index={i} count={form.networks.length}
                onMove={(delta) => change((d) => moveItem(d.networks, i, delta))}
                onRemove={() => change((d) => { d.networks.splice(i, 1); })} />
            </div>
          );
        })}
        <AddButton label="Agregar red" count={form.networks.length} limit={LIMITS.networks}
          onClick={() => change((d) => { d.networks.push(withKey({ label: '', kind: 'url', value: '' })); })} />
      </section>
    </div>
  );
}
