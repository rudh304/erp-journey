/**
 * Self-test bank, built from the chapters at build time (no hand-copied text):
 *  - every «سؤال تفكيري» (think) box: its question, and the answer after **الجواب:**
 *  - every «سؤال: … ← جواب» line inside any box (mostly «مهم للاختبار», also term and compare boxes).
 */
import { getChapters } from './content';
import { inlineText } from './parser/inline';
import type { Block, Inline } from './parser/types';

export interface SelfItem {
  id: string;
  chapter: number;
  num: string;      // section number
  secId: string;
  secTitle: string;
  kind: 'think' | 'quick';
  q: Inline[][];    // paragraphs
  a: Inline[][];
}

const paras = (bs: Block[]): Inline[][] =>
  bs.flatMap((b): Inline[][] => (b.k === 'p' ? [b.text] : b.k === 'ul' || b.k === 'ol' ? b.items.flatMap((i) => [i.text, ...i.sub]) : []));

/** Drop a leading text prefix (e.g. "سؤال:") or a leading bold label (e.g. **الجواب:**). */
function dropLead(nodes: Inline[], re: RegExp): Inline[] {
  const [first, ...rest] = nodes;
  if (!first) return nodes;
  if (first.t === 'bold' && re.test(inlineText(first.c).trim())) return trimStart(rest);
  if (first.t === 'text' && re.test(first.v)) return trimStart([{ ...first, v: first.v.replace(re, '') }, ...rest]);
  return nodes;
}
const trimStart = (nodes: Inline[]): Inline[] => {
  const [first, ...rest] = nodes;
  if (first?.t === 'text') { const v = first.v.replace(/^\s+/, ''); return v ? [{ ...first, v }, ...rest] : rest; }
  return nodes;
};

/** Split a line at its first top-level "←" into [question, answer]. */
function splitArrow(nodes: Inline[]): [Inline[], Inline[]] | null {
  const i = nodes.findIndex((n) => n.t === 'text' && n.v.includes('←'));
  if (i === -1) return null;
  const n = nodes[i] as Extract<Inline, { t: 'text' }>;
  const at = n.v.indexOf('←');
  const before = n.v.slice(0, at).trimEnd();
  const after = n.v.slice(at + 1).trimStart();
  return [
    [...nodes.slice(0, i), ...(before ? [{ t: 'text' as const, v: before }] : [])],
    [...(after ? [{ t: 'text' as const, v: after }] : []), ...nodes.slice(i + 1)],
  ];
}

const Q_PREFIX = /^\s*سؤال:\s*/;

let cache: SelfItem[] | null = null;
export function getSelfTest(): SelfItem[] {
  if (cache) return cache;
  const items: SelfItem[] = [];
  for (const ch of getChapters()) {
    for (const s of ch.sections) {
      const base = { chapter: ch.n, num: s.num!, secId: s.id, secTitle: inlineText(s.title) };
      for (const b of s.blocks) {
        if (b.k !== 'box') continue;
        if (b.type === 'think' && b.answer?.length) {
          const a = paras(b.answer);
          if (a.length) a[0] = dropLead(a[0], /^الجواب:$/);
          items.push({ ...base, id: `${b.id}`, kind: 'think', q: paras(b.body), a });
        }
        if (b.type !== 'think') {
          paras(b.body).forEach((line, k) => {
            if (!Q_PREFIX.test(inlineText(line))) return;
            const parts = splitArrow(line);
            if (!parts) return;
            items.push({ ...base, id: `${b.id}-q${k}`, kind: 'quick', q: [dropLead(parts[0], Q_PREFIX)], a: [parts[1]] });
          });
        }
      }
    }
  }
  return (cache = items);
}
