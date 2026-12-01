// Componentes de plantillas: tarjeta, selector para un post nuevo y diálogo "Guardar como plantilla".
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../api/endpoints';
import { typeInfo, toTemplateApi } from './blocks/blockTypes';
import { Alert, Button, Spinner } from './ui';
import { mapErrors } from '../utils/errors';

/** Fila de íconos con los bloques de la plantilla, en orden. */
export function BlockStrip({ types, max = 8 }) {
  const shown = types.slice(0, max);
  return (
    <div className="block-strip" aria-label={`${types.length} bloques`}>
      {shown.map((type, i) => (
        <span key={i} className="block-icon" title={typeInfo(type).label}>{typeInfo(type).icon}</span>
      ))}
      {types.length > max && <span className="strip-more">+{types.length - max}</span>}
    </div>
  );
}

export function TemplateBadge({ builtIn }) {
  return <span className={`tpl-badge${builtIn ? '' : ' own'}`}>{builtIn ? 'Incluida' : 'Tuya'}</span>;
}

/** Pantalla para elegir con qué empezar un post nuevo. */
export function TemplatePicker({ onPick }) {
  const [templates, setTemplates] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.listTemplates().then(setTemplates).catch((err) => setError(err.message));
  }, []);

  return (
    <div className="picker">
      <div className="page-head">
        <div>
          <div className="crumb"><Link to="/cms/posts">Posts</Link> / <b>Nuevo post</b></div>
          <h1 style={{ marginTop: 8 }}>¿Con qué empezamos?</h1>
          <p>Elige una plantilla para arrancar con una estructura lista, o empieza en blanco.</p>
        </div>
        <Link to="/cms/plantillas" className="btn btn-outline">Administrar plantillas</Link>
      </div>

      <Alert type="error">{error}</Alert>
      {!templates && !error && <Spinner label="Cargando plantillas…" />}

      <div className="tpl-grid">
        <button type="button" className="card tpl-card tpl-blank" onClick={() => onPick(null)}>
          <span className="tpl-blank-plus" aria-hidden="true">+</span>
          <h3>Post en blanco</h3>
          <p>Empieza con un párrafo vacío y arma la estructura tú mismo.</p>
        </button>
        {templates?.map((t) => (
          <button type="button" key={t.id} className="card tpl-card" onClick={() => onPick(t)}>
            <div className="tpl-card-head">
              <h3>{t.name}</h3>
              <TemplateBadge builtIn={t.builtIn} />
            </div>
            <p>{t.description || 'Sin descripción'}</p>
            <BlockStrip types={t.blockTypes} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Diálogo para guardar los bloques del post actual como una plantilla nueva. */
export function SaveTemplateDialog({ blocks, defaultName, onClose, onSaved }) {
  const [name, setName] = useState(defaultName ? `${defaultName} (plantilla)` : '');
  const [description, setDescription] = useState('');
  const [structureOnly, setStructureOnly] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const created = await api.createTemplate({
        name: name.trim(),
        description: description.trim(),
        blocks: toTemplateApi(blocks, { structureOnly }),
      });
      onSaved(created);
    } catch (err) {
      const mapped = err.fields?.length ? mapErrors(err.fields) : null;
      setError(mapped?.fields.name ? 'Escribe un nombre para la plantilla.' : mapped?.fields.blocks ? 'El post no tiene bloques.' : err.message);
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="card modal" role="dialog" aria-modal="true" aria-labelledby="tpl-dialog-title"
        onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <h2 id="tpl-dialog-title">Guardar como plantilla</h2>
        <p className="muted">Se guardan los {blocks.length} bloques de este post. El título y la portada no se incluyen.</p>
        <div className="field">
          <label htmlFor="tpl-name">Nombre</label>
          <input id="tpl-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus />
        </div>
        <div className="field">
          <label htmlFor="tpl-desc">Descripción (opcional)</label>
          <input id="tpl-desc" className="input" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200}
            placeholder="Para qué sirve esta plantilla" />
        </div>
        <fieldset className="choice">
          <legend className="label">¿Qué se guarda?</legend>
          <label className="radio">
            <input type="radio" checked={structureOnly} onChange={() => setStructureOnly(true)} />
            <span><b>Solo la estructura</b><small>Conserva los subtítulos, vacía los textos e imágenes y deja pistas.</small></span>
          </label>
          <label className="radio">
            <input type="radio" checked={!structureOnly} onChange={() => setStructureOnly(false)} />
            <span><b>Estructura y contenido</b><small>Copia los bloques tal como están.</small></span>
          </label>
        </fieldset>
        <Alert type="error">{error}</Alert>
        <div className="modal-actions">
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancelar</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar plantilla'}</Button>
        </div>
      </form>
    </div>
  );
}
