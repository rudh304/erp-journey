import type { Inline } from '../../lib/parser/types';

/** React twin of Inlines.astro, for islands that render parsed content. */
export function InlineView({ nodes }: { nodes: Inline[] }) {
  return (
    <>
      {nodes.map((n, i) =>
        n.t === 'text' ? n.v
        : n.t === 'bold' ? <strong key={i}><InlineView nodes={n.c} /></strong>
        : n.t === 'term' ? <span key={i} className="term" dir="ltr" lang="en">{n.v}</span>
        : <bdi key={i} className={n.calc ? 'calc' : 'ltr'} dir="ltr">{n.v}</bdi>,
      )}
    </>
  );
}
