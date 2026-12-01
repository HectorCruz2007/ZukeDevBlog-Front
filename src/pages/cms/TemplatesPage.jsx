import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../../api/endpoints';
import { Alert, Button, ConfirmDialog, Spinner } from '../../components/ui';
import { BlockStrip, TemplateBadge } from '../../components/templates';
import { formatDate } from '../../utils/format';

export default function TemplatesPage() {
  const [templates, setTemplates] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.listTemplates().then(setTemplates).catch((err) => setError(err.message));
  }, []);
  useEffect(load, [load]);

  async function duplicate(t) {
    setBusy(true);
    setError('');
    try {
      const full = await api.getTemplate(t.id);
      const copy = await api.createTemplate({ name: `${t.name} (copia)`.slice(0, 80), description: full.description, blocks: full.blocks });
      setNotice(`Se creó “${copy.name}”. Ya puedes editarla.`);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await api.deleteTemplate(toDelete.id);
      setNotice(`Se eliminó “${toDelete.name}”.`);
      setToDelete(null);
      load();
    } catch (err) {
      setError(err.message);
      setToDelete(null);
    } finally {
      setBusy(false);
    }
  }

  const builtIn = templates?.filter((t) => t.builtIn) || [];
  const own = templates?.filter((t) => !t.builtIn) || [];

  const card = (t) => (
    <article className="card tpl-card static" key={t.id}>
      <div className="tpl-card-head">
        <h3>{t.name}</h3>
        <TemplateBadge builtIn={t.builtIn} />
      </div>
      <p>{t.description || 'Sin descripción'}</p>
      <BlockStrip types={t.blockTypes} />
      {!t.builtIn && <span className="hint">Actualizada {formatDate(t.updatedAt)}</span>}
      <div className="tpl-actions">
        <Link to={`/cms/posts/new?template=${t.id}`} className="btn btn-primary btn-sm">Usar</Link>
        {!t.builtIn && <Link to={`/cms/plantillas/${t.id}`} className="btn btn-outline btn-sm">Editar</Link>}
        <Button variant="outline" size="sm" onClick={() => duplicate(t)} disabled={busy}>Duplicar</Button>
        {!t.builtIn && <Button variant="danger" size="sm" onClick={() => setToDelete(t)} disabled={busy}>Eliminar</Button>}
      </div>
    </article>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Plantillas</h1>
          <p>Estructuras de bloques para empezar un post. Las incluidas no se pueden cambiar, pero puedes duplicarlas.</p>
        </div>
        <Link to="/cms/plantillas/new" className="btn btn-primary">+ Nueva plantilla</Link>
      </div>

      <Alert type="error">{error}</Alert>
      <Alert type="ok">{notice}</Alert>
      {!templates && !error && <Spinner label="Cargando plantillas…" />}

      {templates && (
        <>
          <section className="tpl-section">
            <h2 className="tpl-section-title">Tus plantillas <span>{own.length}</span></h2>
            {own.length === 0 ? (
              <div className="card tpl-empty">
                Todavía no tienes plantillas propias. Crea una con <b>Nueva plantilla</b>, duplica una incluida
                o usa <b>Guardar como plantilla</b> desde cualquier post.
              </div>
            ) : (
              <div className="tpl-grid">{own.map(card)}</div>
            )}
          </section>
          <section className="tpl-section">
            <h2 className="tpl-section-title">Incluidas <span>{builtIn.length}</span></h2>
            <div className="tpl-grid">{builtIn.map(card)}</div>
          </section>
        </>
      )}

      {toDelete && (
        <ConfirmDialog
          title="¿Eliminar esta plantilla?"
          message={`“${toDelete.name}” se eliminará. Los posts que ya creaste con ella no cambian.`}
          confirmLabel="Eliminar plantilla"
          danger
          busy={busy}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
