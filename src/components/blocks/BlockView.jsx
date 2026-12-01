// Muestra un bloque tal como se ve en el blog (también lo usa la vista previa del editor).

export function BlockView({ block }) {
  switch (block.type) {
    case 'heading':
      return block.level === 3
        ? <h3 className="art-h3">{block.text}</h3>
        : <h2 className="art-h2">{block.text}</h2>;
    case 'paragraph':
      return <p className="art-p">{block.text}</p>;
    case 'image':
      return (
        <figure className="art-figure">
          <img src={block.url} alt={block.alt || block.caption || ''} loading="lazy" />
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      );
    case 'quote':
      return (
        <blockquote className="art-quote">
          <p>“{block.text}”</p>
          {block.author && <cite>— {block.author}</cite>}
        </blockquote>
      );
    case 'list': {
      const Tag = block.style === 'numbered' ? 'ol' : 'ul';
      return <Tag className="art-list">{block.items.filter(Boolean).map((item, i) => <li key={i}>{item}</li>)}</Tag>;
    }
    case 'code':
      return (
        <div className="art-code">
          <span>{block.language}</span>
          <pre><code>{block.code}</code></pre>
        </div>
      );
    case 'divider':
      return <hr className="art-divider" />;
    default:
      return null;
  }
}

export function BlockList({ blocks }) {
  return blocks.map((block, i) => <BlockView key={block._id || i} block={block} />);
}
