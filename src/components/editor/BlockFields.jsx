// Campos que se editan en cada tipo de bloque.
import { AutoTextarea, ImageInput } from './inputs';

export default function BlockFields({ block, onChange }) {
  const set = (patch) => onChange({ ...block, ...patch });
  const ph = (fallback) => block.hint || fallback; // la pista de la plantilla reemplaza el texto de ayuda

  switch (block.type) {
    case 'heading':
      return (
        <div className="bf-heading">
          <select className="bf-level" value={block.level} aria-label="Nivel del subtítulo"
            onChange={(e) => set({ level: Number(e.target.value) })}>
            <option value={2}>H2</option>
            <option value={3}>H3</option>
          </select>
          <AutoTextarea className={`bf-heading-text level-${block.level}`} value={block.text}
            onChange={(text) => set({ text })} placeholder={ph('Subtítulo')} aria-label="Texto del subtítulo" />
        </div>
      );

    case 'paragraph':
      return <AutoTextarea className="bf-paragraph" value={block.text} onChange={(text) => set({ text })}
        placeholder={ph('Escribe un párrafo…')} aria-label="Texto del párrafo" />;

    case 'image':
      return (
        <div className="bf-image">
          <ImageInput value={block.url} onChange={(url) => set({ url })} hint={block.hint} />
          <div className="bf-row">
            <input className="input input-sm" placeholder="Pie de foto (opcional)" aria-label="Pie de foto"
              value={block.caption} onChange={(e) => set({ caption: e.target.value })} />
            <input className="input input-sm" placeholder="Texto alternativo (opcional)" aria-label="Texto alternativo"
              value={block.alt} onChange={(e) => set({ alt: e.target.value })} />
          </div>
        </div>
      );

    case 'quote':
      return (
        <div className="bf-quote">
          <AutoTextarea className="bf-quote-text" value={block.text} onChange={(text) => set({ text })}
            placeholder={ph('Frase destacada')} aria-label="Texto de la cita" />
          <input className="bf-quote-author" placeholder="— Autor (opcional)" aria-label="Autor de la cita"
            value={block.author} onChange={(e) => set({ author: e.target.value })} />
        </div>
      );

    case 'list':
      return (
        <div className="bf-list">
          <div className="segmented" role="group" aria-label="Estilo de lista">
            <button type="button" className={block.style === 'bullet' ? 'on' : ''} onClick={() => set({ style: 'bullet' })}>• Viñetas</button>
            <button type="button" className={block.style === 'numbered' ? 'on' : ''} onClick={() => set({ style: 'numbered' })}>1. Numerada</button>
          </div>
          <AutoTextarea className={`bf-list-items ${block.style}`} value={block.items.join('\n')}
            onChange={(text) => set({ items: text.split('\n') })} placeholder={ph('Un elemento por línea')} aria-label="Elementos de la lista" />
          <span className="hint">Un elemento por línea</span>
        </div>
      );

    case 'code':
      return (
        <div className="bf-code">
          <input className="bf-code-lang" value={block.language} onChange={(e) => set({ language: e.target.value })}
            placeholder="lenguaje" aria-label="Lenguaje" />
          <AutoTextarea className="bf-code-text" value={block.code} onChange={(code) => set({ code })}
            placeholder={ph('// código')} aria-label="Código" spellCheck={false} />
        </div>
      );

    case 'divider':
      return <hr className="bf-divider" />;

    default:
      return null;
  }
}
