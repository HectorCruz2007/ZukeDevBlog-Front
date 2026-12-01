const BLOCK_FIELDS = { url: 'la URL de la imagen', text: 'el texto', items: 'al menos un elemento', code: 'el código', level: 'el nivel' };

/**
 * Convierte los "fields" de un error 400 en mensajes por campo y por bloque.
 * Ejemplo: ["title", "blocks.2.url"] -> { fields: { title: '…' }, blocks: { 2: 'Falta completar la URL de la imagen.' } }
 */
export function mapErrors(fields = []) {
  const result = { fields: {}, blocks: {} };
  for (const field of fields) {
    const [first, index, sub] = field.split('.');
    if (first === 'blocks' && index !== undefined) {
      result.blocks[Number(index)] = sub ? `Falta completar ${BLOCK_FIELDS[sub] || sub}.` : 'Este bloque no es válido.';
    } else if (first === 'blocks') {
      result.fields.blocks = 'Agrega al menos un bloque.';
    } else {
      result.fields[first] = 'Este campo es obligatorio.';
    }
  }
  return result;
}

export const noErrors = () => ({ fields: {}, blocks: {} });
