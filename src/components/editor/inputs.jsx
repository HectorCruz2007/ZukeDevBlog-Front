import { useLayoutEffect, useRef, useState } from 'react';
import { uploadImage } from '../../api/endpoints';
import { Button } from '../ui';

/** Textarea que crece con el texto. */
export function AutoTextarea({ value, onChange, className = '', ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea ref={ref} rows={1} className={`auto-textarea ${className}`} value={value}
      onChange={(e) => onChange(e.target.value)} {...props} />
  );
}

/** Imagen: se sube con POST /images o se pega una URL. */
export function ImageInput({ value, onChange, compact = false, label = 'Imagen', hint }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [broken, setBroken] = useState(false);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const { url } = await uploadImage(file);
      setBroken(false);
      onChange(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`image-input${compact ? ' compact' : ''}`}>
      {value && !broken ? (
        <img className="image-preview" src={value} alt={`Vista previa: ${label}`} onError={() => setBroken(true)} />
      ) : (
        <div className="image-placeholder" onClick={() => fileRef.current?.click()}>
          {broken ? 'No se pudo cargar la imagen' : busy ? 'Subiendo…' : compact ? 'Sin portada' : hint ? `${hint} · haz clic para subirla` : 'Haz clic para subir una imagen'}
        </div>
      )}
      <div className="image-controls">
        <input ref={fileRef} type="file" accept="image/png,image/jpeg" hidden onChange={handleFile} />
        <Button variant="outline" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy ? 'Subiendo…' : value ? 'Cambiar imagen' : 'Subir imagen'}
        </Button>
        {value && <Button variant="outline" size="sm" onClick={() => { setBroken(false); onChange(''); }}>Quitar</Button>}
        {!compact && <span className="hint">JPG o PNG, máximo 5 MB</span>}
      </div>
      <input className="input input-sm mono" placeholder="o pega la URL de una imagen" aria-label={`URL de ${label}`}
        value={value} onChange={(e) => { setBroken(false); onChange(e.target.value); }} />
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
