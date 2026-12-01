import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { Alert, Button, ConfirmDialog, Spinner } from '../../components/ui';
import BlockEditor, { BlockMenu } from '../../components/editor/BlockEditor';
import { AutoTextarea } from '../../components/editor/inputs';
import { BLOCK_TYPES, createBlock, fromApi, mergeCatalog, toTemplateApi } from '../../components/blocks/blockTypes';
import { mapErrors, noErrors } from '../../utils/errors';

const emptyTemplate = () => ({ name: '', description: '', builtIn: false, blocks: [createBlock('heading'), createBlock('paragraph')] });

export default function TemplateEditorPage() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const [tpl, setTpl] = useState(isNew ? emptyTemplate : null);
  const [catalog, setCatalog] = useState(BLOCK_TYPES);
  const [selectedId, setSelectedId] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState(noErrors);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    api.getBlockTypes().then((types) => setCatalog(mergeCatalog(types))).catch(() => {});
  }, []);

  useEffect(() => {
    if (isNew) { setTpl(emptyTemplate()); return; }
    setTpl(null);
    api.getTemplate(id)
      .then((t) => setTpl({ name: t.name, description: t.description, builtIn: t.builtIn, blocks: fromApi(t.blocks) }))
      .catch((err) => setLoadError(err.status === 404 ? 'Esta plantilla no existe o ya fue eliminada.' : err.message));
  }, [id, isNew]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function change(patch) {
    setTpl((t) => ({ ...t, ...patch }));
    setDirty(true);
    setSaved(false);
    setError('');
    if (patch.blocks) setErrors((e) => ({ ...e, blocks: {} }));
  }

  function addBlock(type) {
    const block = createBlock(type);
    const index = tpl.blocks.findIndex((b) => b._id === selectedId);
    const blocks = index === -1 ? [...tpl.blocks, block] : [...tpl.blocks.slice(0, index + 1), block, ...tpl.blocks.slice(index + 1)];
    change({ blocks });
    setSelectedId(block._id);
  }

  async function save() {
    setSaving(true);
    setError('');
    setErrors(noErrors());
    const payload = { name: tpl.name.trim(), description: tpl.description.trim(), blocks: toTemplateApi(tpl.blocks) };
    try {
      if (isNew) {
        const created = await api.createTemplate(payload);
        setDirty(false);
        navigate(`/cms/plantillas/${created.id}`, { replace: true });
        return;
      }
      await api.updateTemplate(id, payload);
      setDirty(false);
      setSaved(true);
    } catch (err) {
      if (err.status === 400 && err.fields.length) {
        setErrors(mapErrors(err.fields));
        setError('No se pudo guardar: revisa los campos marcados en rojo.');
      } else {
        setError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    try {
      await api.deleteTemplate(id);
      setDirty(false);
      navigate('/cms/plantillas', { replace: true });
    } catch (err) {
      setError(err.message);
      setConfirmDelete(false);
    }
  }

  if (loadError) {
    return (
      <div className="center-state">
        <h2>No se pudo abrir la plantilla</h2>
        <p>{loadError}</p>
        <Link to="/cms/plantillas" className="btn btn-outline">Volver a las plantillas</Link>
      </div>
    );
  }
  if (!tpl) return <Spinner label="Cargando la plantilla…" />;

  const readOnly = tpl.builtIn;

  return (
    <div className="editor-page">
      <div className="editor-top">
        <div className="editor-top-info">
          <div className="crumb"><Link to="/cms/plantillas">Plantillas</Link> / <b>{isNew ? 'Nueva plantilla' : tpl.name || 'Plantilla'}</b></div>
          <div className="editor-state">
            <span className={dirty ? 'dirty' : ''}>{saving ? 'Guardando…' : dirty ? 'Cambios sin guardar' : saved ? 'Guardada' : isNew ? 'Plantilla nueva, todavía sin guardar' : 'Sin cambios'}</span>
          </div>
        </div>
        <div className="editor-actions">
          {!isNew && <Link to={`/cms/posts/new?template=${id}`} className="btn btn-outline">Usar en un post</Link>}
          {!readOnly && <Button onClick={save} disabled={saving}>{isNew ? 'Crear plantilla' : 'Guardar plantilla'}</Button>}
        </div>
      </div>

      {readOnly && <Alert type="info">Esta plantilla viene incluida y no se puede modificar. Duplícala desde la lista de plantillas para crear tu versión.</Alert>}
      <Alert type="error">{error}</Alert>

      <div className="editor-body">
        <section className="card canvas" aria-label="Plantilla">
          <fieldset className="doc" disabled={readOnly}>
            <div className="doc-head">
              <AutoTextarea className={`doc-title${errors.fields.name ? ' has-error' : ''}`} value={tpl.name}
                onChange={(name) => change({ name })} placeholder="Nombre de la plantilla" aria-label="Nombre" maxLength={80} />
              {errors.fields.name && <p className="field-error">El nombre es obligatorio.</p>}
              <AutoTextarea className="doc-subtitle" value={tpl.description} onChange={(description) => change({ description })}
                placeholder="Descripción: para qué tipo de post sirve (opcional)" aria-label="Descripción" maxLength={200} />
            </div>
            <hr className="doc-sep" />
            <Alert type="info">
              Lo que escribas en los bloques aparecerá ya escrito en el post. Deja vacíos los bloques que se llenan al escribir
              y usa la <b>pista</b> (al seleccionar un bloque) para explicar qué va en cada uno.
            </Alert>
            {errors.fields.blocks && <Alert type="error">{errors.fields.blocks}</Alert>}
            <BlockEditor
              blocks={tpl.blocks}
              onChange={(blocks) => change({ blocks })}
              selectedId={readOnly ? null : selectedId}
              onSelect={setSelectedId}
              errors={errors.blocks}
              catalog={catalog}
              templateMode
            />
          </fieldset>
        </section>

        <aside className="editor-panel">
          {!readOnly && (
            <section className="card panel-card">
              <h3>Agregar bloque</h3>
              <p className="hint">Se inserta debajo del bloque seleccionado</p>
              <BlockMenu catalog={catalog} onPick={addBlock} />
            </section>
          )}
          <section className="card panel-card">
            <h3>Cómo funcionan</h3>
            <ul className="tpl-help">
              <li>Al crear un post nuevo puedes elegir esta plantilla y el editor empieza con estos bloques.</li>
              <li>Las pistas se ven como texto de ayuda gris y no se publican.</li>
              <li>Un post no se puede guardar con bloques vacíos: hay que llenarlos o eliminarlos.</li>
            </ul>
          </section>
          {!isNew && !readOnly && <Button variant="danger" block onClick={() => setConfirmDelete(true)}>Eliminar plantilla</Button>}
        </aside>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title="¿Eliminar esta plantilla?"
          message="Los posts que ya creaste con ella no cambian."
          confirmLabel="Eliminar plantilla"
          danger
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}
