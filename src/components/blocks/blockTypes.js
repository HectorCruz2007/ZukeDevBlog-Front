// Tipos de bloque del editor: textos e íconos del front y cómo crear un bloque vacío.
// Los nombres oficiales vienen de GET /blocks; esta lista es el respaldo si la API no responde.

export const BLOCK_TYPES = [
  { type: 'heading', label: 'Subtítulo', desc: 'Encabezado de sección', icon: 'H2', create: () => ({ type: 'heading', level: 2, text: '' }) },
  { type: 'paragraph', label: 'Párrafo', desc: 'Texto normal', icon: '¶', create: () => ({ type: 'paragraph', text: '' }) },
  { type: 'image', label: 'Imagen', desc: 'Foto con pie opcional', icon: 'IMG', create: () => ({ type: 'image', url: '', alt: '', caption: '' }) },
  { type: 'quote', label: 'Cita', desc: 'Frase destacada', icon: '“', create: () => ({ type: 'quote', text: '', author: '' }) },
  { type: 'list', label: 'Lista', desc: 'Con viñetas o numerada', icon: '1.', create: () => ({ type: 'list', style: 'bullet', items: [''] }) },
  { type: 'code', label: 'Código', desc: 'Bloque de código', icon: '</>', create: () => ({ type: 'code', language: 'text', code: '' }) },
  { type: 'divider', label: 'Separador', desc: 'Línea divisoria', icon: '—', create: () => ({ type: 'divider' }) },
];

export const typeInfo = (type) => BLOCK_TYPES.find((t) => t.type === type) || { label: type, icon: '?' };

/** Une el catálogo de la API (GET /blocks) con los íconos locales. */
export function mergeCatalog(apiTypes) {
  if (!Array.isArray(apiTypes) || apiTypes.length === 0) return BLOCK_TYPES;
  return apiTypes
    .map((t) => {
      const local = BLOCK_TYPES.find((l) => l.type === t.type);
      return local ? { ...local, label: t.label || local.label } : null;
    })
    .filter(Boolean);
}

const newId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `b${Date.now()}${Math.random().toString(16).slice(2)}`);

/** Bloque nuevo con un id interno (_id) que solo usa React. */
export const createBlock = (type) => ({ ...typeInfo(type).create(), _id: newId() });

/** Copia de un bloque con id nuevo. */
export const cloneBlock = (block) => ({ ...structuredClone(block), _id: newId() });

/** Bloques que llegan de la API -> bloques del editor. */
export const fromApi = (blocks = []) =>
  blocks.map((b) => ({
    ...b,
    ...(b.type === 'image' ? { alt: b.alt || '', caption: b.caption || '' } : {}),
    ...(b.type === 'quote' ? { author: b.author || '' } : {}),
    _id: newId(),
  }));

/** Bloques del editor -> lo que espera la API para un post (sin _id, pistas ni campos opcionales vacíos). */
export function toApi(blocks) {
  return blocks.map(({ _id, hint, ...b }) => {
    if (b.type === 'image') {
      const out = { type: 'image', url: b.url.trim(), alt: b.alt.trim() };
      if (b.caption.trim()) out.caption = b.caption.trim();
      return out;
    }
    if (b.type === 'quote') {
      const out = { type: 'quote', text: b.text };
      if (b.author.trim()) out.author = b.author.trim();
      return out;
    }
    if (b.type === 'list') return { ...b, items: b.items.map((i) => i.trim()).filter(Boolean) };
    if (b.type === 'code') return { ...b, language: b.language.trim() || 'text' };
    return b;
  });
}

// Pista por defecto de cada tipo, para plantillas guardadas "solo con la estructura"
const DEFAULT_HINTS = {
  paragraph: 'Escribe un párrafo',
  image: 'Agrega una imagen',
  quote: 'Una frase destacada',
  list: 'Un elemento por línea',
  code: 'Código de ejemplo',
};

/**
 * Bloques del editor -> lo que espera la API para una plantilla.
 * structureOnly: vacía los textos (menos los subtítulos) y deja una pista en su lugar.
 */
export function toTemplateApi(blocks, { structureOnly = false } = {}) {
  return blocks.map(({ _id, ...b }) => {
    const hint = (b.hint || '').trim() || (structureOnly ? DEFAULT_HINTS[b.type] : '');
    const out = { ...b };
    delete out.hint;
    if (structureOnly && b.type !== 'heading') {
      if ('text' in out) out.text = '';
      if (b.type === 'image') { out.url = ''; out.caption = ''; out.alt = ''; }
      if (b.type === 'list') out.items = [''];
      if (b.type === 'code') out.code = '';
      if (b.type === 'quote') out.author = '';
    }
    if (b.type === 'image') {
      out.url = out.url.trim();
      if (!out.caption?.trim()) delete out.caption;
    }
    if (b.type === 'quote' && !out.author?.trim()) delete out.author;
    if (b.type === 'list') {
      const items = out.items.map((i) => i.trim()).filter(Boolean);
      out.items = items.length ? items : [''];
    }
    if (b.type === 'code') out.language = out.language.trim() || 'text';
    if (hint) out.hint = hint;
    return out;
  });
}
