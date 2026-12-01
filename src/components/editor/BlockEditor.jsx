// Lista de bloques del documento: seleccionar, editar, mover (botones o arrastrar), duplicar y borrar.
import { useState } from 'react';
import BlockFields from './BlockFields';
import { cloneBlock, createBlock, typeInfo } from '../blocks/blockTypes';

function DragHandle(props) {
  return (
    <span className="drag-handle" title="Arrastra para mover" aria-hidden="true" {...props}>
      {[0, 1, 2].map((r) => <span key={r}><i /><i /></span>)}
    </span>
  );
}

function EditorBlock({ block, index, total, selected, error, dropTarget, templateMode, onSelect, onChange, onMove, onDuplicate, onRemove, dragProps }) {
  const info = typeInfo(block.type);
  return (
    <div
      className={`eblock${selected ? ' selected' : ''}${error ? ' has-error' : ''}${dropTarget ? ' drop-target' : ''}`}
      onFocusCapture={onSelect}
      onMouseDown={onSelect}
      {...dragProps.zone}
    >
      <div className="eblock-gutter">
        <DragHandle draggable {...dragProps.handle} />
      </div>
      <div className="eblock-body">
        {selected && (
          <div className="eblock-toolbar" role="toolbar" aria-label={`Bloque ${index + 1}: ${info.label}`}>
            <span className="eblock-type">{info.label}</span>
            <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Subir bloque" title="Subir">↑</button>
            <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} aria-label="Bajar bloque" title="Bajar">↓</button>
            <button type="button" onClick={onDuplicate}>Duplicar</button>
            <button type="button" className="danger" onClick={onRemove}>Eliminar</button>
          </div>
        )}
        <BlockFields block={block} onChange={onChange} />
        {templateMode && selected && block.type !== 'divider' && (
          <label className="hint-field">
            <span>Pista para quien escriba</span>
            <input className="input input-sm" value={block.hint || ''} placeholder="Ej.: Cuenta cómo empezó el viaje"
              onChange={(e) => onChange({ ...block, hint: e.target.value })} />
          </label>
        )}
        {error && <p className="field-error">{error}</p>}
      </div>
    </div>
  );
}

/** Menú pequeño con los tipos de bloque. */
export function BlockMenu({ catalog, onPick, compact }) {
  return (
    <div className={`block-menu${compact ? ' compact' : ''}`}>
      {catalog.map((t) => (
        <button type="button" key={t.type} className="block-option" onClick={() => onPick(t.type)}>
          <span className="block-icon">{t.icon}</span>
          <span>
            <strong>{t.label}</strong>
            {!compact && <small>{t.desc}</small>}
          </span>
        </button>
      ))}
    </div>
  );
}

export default function BlockEditor({ blocks, onChange, selectedId, onSelect, errors, catalog, templateMode = false }) {
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const update = (index, block) => onChange(blocks.map((b, i) => (i === index ? block : b)));

  function move(from, to) {
    if (to < 0 || to >= blocks.length || from === to) return;
    const next = [...blocks];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  }

  function duplicate(index) {
    const copy = cloneBlock(blocks[index]);
    onChange([...blocks.slice(0, index + 1), copy, ...blocks.slice(index + 1)]);
    onSelect(copy._id);
  }

  function remove(index) {
    const next = blocks.filter((_, i) => i !== index);
    onChange(next);
    onSelect(next[Math.min(index, next.length - 1)]?._id || null);
  }

  function addAtEnd(type) {
    const block = createBlock(type);
    onChange([...blocks, block]);
    onSelect(block._id);
    setMenuOpen(false);
  }

  const dragProps = (index) => ({
    handle: {
      onDragStart: (e) => { setDragIndex(index); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(index)); },
      onDragEnd: () => { setDragIndex(null); setOverIndex(null); },
    },
    zone: {
      onDragOver: (e) => { if (dragIndex !== null) { e.preventDefault(); setOverIndex(index); } },
      onDrop: (e) => { e.preventDefault(); if (dragIndex !== null) move(dragIndex, index); setDragIndex(null); setOverIndex(null); },
    },
  });

  return (
    <div className="eblocks">
      {blocks.map((block, index) => (
        <EditorBlock
          key={block._id}
          block={block}
          index={index}
          total={blocks.length}
          selected={block._id === selectedId}
          error={errors[index]}
          dropTarget={overIndex === index && dragIndex !== index}
          templateMode={templateMode}
          onSelect={() => block._id !== selectedId && onSelect(block._id)}
          onChange={(b) => update(index, b)}
          onMove={(dir) => move(index, index + dir)}
          onDuplicate={() => duplicate(index)}
          onRemove={() => remove(index)}
          dragProps={dragProps(index)}
        />
      ))}

      <div className="eblock-add">
        <button type="button" className="add-circle" aria-expanded={menuOpen} aria-label="Agregar bloque al final"
          onClick={() => setMenuOpen((o) => !o)}>+</button>
        <span className="muted">{blocks.length ? 'Agrega un bloque al final' : 'Todavía no hay bloques: agrega el primero'}</span>
        {menuOpen && <div className="add-popover"><BlockMenu catalog={catalog} onPick={addAtEnd} compact /></div>}
      </div>
    </div>
  );
}
