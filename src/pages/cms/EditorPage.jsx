import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { Alert, Button, ConfirmDialog, Spinner, StatusPill } from '../../components/ui';
import BlockEditor, { BlockMenu } from '../../components/editor/BlockEditor';
import { AutoTextarea, ImageInput } from '../../components/editor/inputs';
import { BlockList } from '../../components/blocks/BlockView';
import { BLOCK_TYPES, createBlock, fromApi, mergeCatalog, toApi } from '../../components/blocks/blockTypes';
import { SaveTemplateDialog, TemplatePicker } from '../../components/templates';
import { formatDateTime } from '../../utils/format';
import { mapErrors, noErrors } from '../../utils/errors';

const emptyPost = (blocks = [createBlock('paragraph')]) => ({ title: '', subtitle: '', coverImage: '', status: 'draft', blocks });

export default function EditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const templateParam = params.get('template'); // "blank" o el id de una plantilla
  const navigate = useNavigate();
  const isNew = !id;

  const [post, setPost] = useState(null);
  const [meta, setMeta] = useState(null); // slug, autor y fechas del post guardado
  const [basedOn, setBasedOn] = useState(''); // nombre de la plantilla usada
  const [selectedId, setSelectedId] = useState(null);
  const [catalog, setCatalog] = useState(BLOCK_TYPES);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [pendingSite, setPendingSite] = useState(false); // el post publicado cambió y el sitio aún no se regeneró
  const [fieldErrors, setFieldErrors] = useState(noErrors);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [preview, setPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Catálogo de bloques desde la API (GET /blocks)
  useEffect(() => {
    api.getBlockTypes().then((types) => setCatalog(mergeCatalog(types))).catch(() => setCatalog(BLOCK_TYPES));
  }, []);

  // Cargar el post (al editar) o la plantilla elegida (al crear)
  useEffect(() => {
    setPost(null);
    setLoadError('');
    setMeta(null);
    setDirty(false);
    setBasedOn('');
    if (isNew) {
      if (!templateParam) return; // se muestra el selector de plantillas
      if (templateParam === 'blank') {
        setPost(emptyPost());
        return;
      }
      api.getTemplate(templateParam)
        .then((t) => { setPost(emptyPost(fromApi(t.blocks))); setBasedOn(t.name); })
        .catch((err) => setLoadError(err.status === 404 ? 'Esa plantilla no existe o ya fue eliminada.' : err.message));
      return;
    }
    api.getPost(id)
      .then((data) => {
        setPost({ title: data.title, subtitle: data.subtitle, coverImage: data.coverImage || '', status: data.status, blocks: fromApi(data.blocks) });
        setMeta({ slug: data.slug, author: data.author, createdAt: data.createdAt, updatedAt: data.updatedAt });
      })
      .catch((err) => setLoadError(err.status === 404 ? 'Este post no existe o ya fue eliminado.' : err.message));
  }, [id, isNew, templateParam]);

  // Aviso del navegador si hay cambios sin guardar
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = useCallback((patch) => {
    setPost((p) => ({ ...p, ...patch }));
    setDirty(true);
    setError(''); // al corregir, se quita el aviso general
  }, []);

  function changeBlocks(blocks) {
    // al editar los bloques, se quitan sus mensajes de error
    setFieldErrors((fe) => ({ ...fe, blocks: {} }));
    change({ blocks });
  }

  function addBlock(type) {
    const block = createBlock(type);
    const index = post.blocks.findIndex((b) => b._id === selectedId);
    const blocks = index === -1 ? [...post.blocks, block] : [...post.blocks.slice(0, index + 1), block, ...post.blocks.slice(index + 1)];
    changeBlocks(blocks);
    setSelectedId(block._id);
    setPreview(false);
  }

  /** Después de publicar se genera el sitio y se lleva a la persona a ver el avance. */
  async function generateSite(saved) {
    try {
      const { buildId } = await api.startBuild();
      navigate(`/cms/sitio/builds/${buildId}`, { replace: true });
    } catch (err) {
      // El post ya quedó publicado; solo falló el arranque de la generación
      const why = err.status === 409
        ? 'ya hay una generación en proceso. Cuando termine, vuelve a generar el sitio para incluirlo.'
        : `no se pudo iniciar la generación (${err.message}).`;
      navigate('/cms/sitio', { replace: true, state: { notice: `El post “${saved.title}” se publicó, pero ${why}` } });
    }
  }

  async function save(status = post.status, onSaved = null) {
    setSaving(true);
    setError('');
    setNotice(null);
    setPendingSite(false);
    setFieldErrors(noErrors());
    const payload = {
      title: post.title.trim(),
      subtitle: post.subtitle.trim(),
      coverImage: post.coverImage.trim() || null,
      status,
      blocks: toApi(post.blocks),
    };
    try {
      if (isNew) {
        const created = await api.createPost(payload);
        setDirty(false);
        if (onSaved) await onSaved(created);
        else navigate(`/cms/posts/${created.id}`, { replace: true });
        return;
      }
      const updated = await api.updatePost(id, payload);
      setPost((p) => ({ ...p, status: updated.status }));
      setMeta({ slug: updated.slug, author: updated.author, createdAt: updated.createdAt, updatedAt: updated.updatedAt });
      setDirty(false);
      setSavedAt(new Date());
      if (onSaved) await onSaved(updated);
      else if (updated.status === 'published') setPendingSite(true); // guardar no cambia el blog hasta generar el sitio
    } catch (err) {
      if (err.status === 400 && err.fields.length) {
        setFieldErrors(mapErrors(err.fields));
        setError('No se pudo guardar: revisa los campos marcados en rojo. Si usaste una plantilla, llena los bloques que siguen vacíos o elimínalos.');
      } else {
        setError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  const publish = () => save('published', generateSite);

  async function remove() {
    try {
      await api.deletePost(id);
      setDirty(false);
      navigate('/cms/posts', { replace: true });
    } catch (err) {
      setError(err.message);
      setConfirmDelete(false);
    }
  }

  const saveState = useMemo(() => {
    if (saving) return 'Guardando…';
    if (dirty) return 'Cambios sin guardar';
    if (savedAt) return `Guardado a las ${savedAt.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}`;
    if (meta) return `Actualizado ${formatDateTime(meta.updatedAt)}`;
    return 'Post nuevo, todavía sin guardar';
  }, [saving, dirty, savedAt, meta]);

  if (loadError) {
    return (
      <div className="center-state">
        <h2>No se pudo abrir {isNew ? 'la plantilla' : 'el post'}</h2>
        <p>{loadError}</p>
        <Link to={isNew ? '/cms/posts/new' : '/cms/posts'} className="btn btn-outline">Volver</Link>
      </div>
    );
  }
  if (isNew && !templateParam) {
    return <TemplatePicker onPick={(t) => navigate(`/cms/posts/new?template=${t ? t.id : 'blank'}`)} />;
  }
  if (!post) return <Spinner label={isNew ? 'Preparando el post…' : 'Cargando el post…'} />;

  const fe = fieldErrors.fields;

  return (
    <div className="editor-page">
      <div className="editor-top">
        <div className="editor-top-info">
          <div className="crumb">
            <Link to="/cms/posts">Posts</Link> / <b>{isNew ? 'Nuevo post' : 'Editar post'}</b>
            {basedOn && (
              <span className="based-on">
                · Plantilla: {basedOn}
                {/* solo se puede cambiar antes de escribir, para no perder lo escrito */}
                {!dirty && <> · <Link to="/cms/posts/new">cambiar</Link></>}
              </span>
            )}
          </div>
          <div className="editor-state">
            <StatusPill status={post.status} />
            <span className={dirty ? 'dirty' : ''}>{saveState}</span>
          </div>
        </div>
        <div className="editor-actions">
          <Button variant="outline" onClick={() => setPreview((p) => !p)} aria-pressed={preview}>
            {preview ? 'Seguir editando' : 'Vista previa'}
          </Button>
          <Button variant={post.status === 'published' ? 'primary' : 'outline'} onClick={() => save()} disabled={saving}>
            {post.status === 'published' ? 'Guardar cambios' : 'Guardar borrador'}
          </Button>
          {post.status === 'draft' && (
            <Button onClick={publish} disabled={saving}>Publicar y generar sitio</Button>
          )}
        </div>
      </div>

      <Alert type="error">{error}</Alert>
      {pendingSite && (
        <Alert type="info">
          Cambios guardados. El blog publicado no cambia hasta que generes el sitio de nuevo. <Link to="/cms/sitio"><u>Generar sitio</u></Link>
        </Alert>
      )}
      {notice && (
        <Alert type="ok">
          Plantilla “{notice.name}” guardada. Ya aparece al crear un post nuevo. <Link to="/cms/plantillas"><u>Ver plantillas</u></Link>
        </Alert>
      )}

      <div className="editor-body">
        <section className="card canvas" aria-label="Documento">
          <div className="doc">
            {preview ? (
              <article className="article preview">
                <h1 className="art-title">{post.title || 'Sin título'}</h1>
                <p className="art-lead">{post.subtitle}</p>
                {post.coverImage && <img className="art-cover" src={post.coverImage} alt="" />}
                <BlockList blocks={post.blocks} />
              </article>
            ) : (
              <>
                <div className="doc-head">
                  <AutoTextarea className={`doc-title${fe.title ? ' has-error' : ''}`} value={post.title}
                    onChange={(title) => change({ title })} placeholder="Título del post" aria-label="Título" />
                  {fe.title && <p className="field-error">El título es obligatorio.</p>}
                  <AutoTextarea className={`doc-subtitle${fe.subtitle ? ' has-error' : ''}`} value={post.subtitle}
                    onChange={(subtitle) => change({ subtitle })} placeholder="Subtítulo (se muestra en las listas del blog)" aria-label="Subtítulo" />
                  {fe.subtitle && <p className="field-error">El subtítulo es obligatorio.</p>}
                </div>
                <hr className="doc-sep" />
                {fe.blocks && <Alert type="error">{fe.blocks}</Alert>}
                <BlockEditor
                  blocks={post.blocks}
                  onChange={changeBlocks}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  errors={fieldErrors.blocks}
                  catalog={catalog}
                />
              </>
            )}
          </div>
        </section>

        <aside className="editor-panel">
          <section className="card panel-card">
            <h3>Agregar bloque</h3>
            <p className="hint">Se inserta debajo del bloque seleccionado</p>
            <BlockMenu catalog={catalog} onPick={addBlock} />
          </section>

          <section className="card panel-card">
            <h3>Ajustes del post</h3>
            <div className="field">
              <span className="label">Estado</span>
              <div className="radios" role="radiogroup" aria-label="Estado">
                {[['draft', 'Borrador'], ['published', 'Publicado']].map(([value, label]) => (
                  <label key={value} className="radio">
                    <input type="radio" name="status" checked={post.status === value} onChange={() => change({ status: value })} />
                    {label}
                  </label>
                ))}
              </div>
            </div>
            <div className="field">
              <span className="label">Portada</span>
              <ImageInput compact value={post.coverImage} onChange={(coverImage) => change({ coverImage })} label="portada" />
            </div>
            <div className="field">
              <span className="label">Slug</span>
              <input className="input mono" readOnly value={meta ? `/${meta.slug}` : 'Se genera al guardar'} aria-label="Slug" />
            </div>
            {meta && (
              <dl className="kv">
                <div><dt>Autor</dt><dd>{meta.author.name}</dd></div>
                <div><dt>Creado</dt><dd>{formatDateTime(meta.createdAt)}</dd></div>
              </dl>
            )}
          </section>

          <Button variant="outline" block onClick={() => setSavingTemplate(true)} disabled={!post.blocks.length}>
            Guardar como plantilla
          </Button>
          {!isNew && <Button variant="danger" block onClick={() => setConfirmDelete(true)}>Eliminar post</Button>}
        </aside>
      </div>

      {savingTemplate && (
        <SaveTemplateDialog
          blocks={post.blocks}
          defaultName={post.title.trim()}
          onClose={() => setSavingTemplate(false)}
          onSaved={(t) => { setSavingTemplate(false); setNotice(t); }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="¿Eliminar este post?"
          message="Se eliminará del CMS. Si ya estaba en el blog, desaparecerá cuando vuelvas a generar el sitio."
          confirmLabel="Eliminar post"
          danger
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}
