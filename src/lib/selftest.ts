/**
 * Self-test bank, built from the chapters at build time (no hand-copied text):
 *  - every «سؤال تفكيري» (think) box: its question, and the answer after **الجواب:**
 *  - every «سؤال: … ← جواب» line inside any box (mostly «مهم للاختبار», also term and compare boxes).
 */
import { getChapters } from './content';
import { inlineText, parseInline } from './parser/inline';
import { SELFTEST_CONTEXT } from '../data/selftest-context';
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
const text = (nodes: Inline[]) => inlineText(nodes).trim();

/** Split at a character in a top-level text node: [up to and including it, the rest]. `last` searches from the end. */
function splitAtChar(nodes: Inline[], chars: string, last = false): [Inline[], Inline[]] | null {
  const order = nodes.map((_, i) => i);
  if (last) order.reverse();
  for (const i of order) {
    const n = nodes[i];
    if (n.t !== 'text') continue;
    const positions = [...n.v].map((c, j) => (chars.includes(c) ? j : -1)).filter((j) => j >= 0);
    if (!positions.length) continue;
    const at = last ? positions[positions.length - 1] : positions[0];
    const head = [...n.v].slice(0, at + 1).join('');
    const tail = [...n.v].slice(at + 1).join('').replace(/^\s+/, '');
    return [[...nodes.slice(0, i), { t: 'text', v: head }], [...(tail ? [{ t: 'text' as const, v: tail }] : []), ...nodes.slice(i + 1)]];
  }
  return null;
}

/**
 * «… خاص ← أي استراتيجية؟ Vanilla»: the arrow came before the end of the question. When the question
 * has no closing punctuation and the answer opens with a «…؟», that «…؟» belongs to the question.
 */
export function moveQuestionTail(q: Inline[], a: Inline[]): [Inline[], Inline[]] {
  if (/[؟?.]$/.test(text(q)) || !text(a).includes('؟')) return [q, a];
  const parts = splitAtChar(a, '؟');
  if (!parts || !text(parts[1])) return [q, a];
  return [[...q, { t: 'text', v: '. ' }, ...trimStart(parts[0])], parts[1]];
}

/**
 * A follow-up inside an answer («… وما الذي يحققه أساسًا؟ ← …») becomes its own question.
 * Returns the answer without it, and the follow-ups as [question, answer] pairs.
 */
export function followUps(a: Inline[][]): { a: Inline[][]; more: [Inline[], Inline[]][] } {
  const keep: Inline[][] = [];
  const more: [Inline[], Inline[]][] = [];
  for (const para of a) {
    const parts = splitArrow(para);
    if (!parts || !text(parts[0]).endsWith('؟')) { keep.push(para); continue; }
    // the follow-up may come after the end of the previous answer on the same line: «… أ. وما …؟ ←»
    const cut = splitAtChar(parts[0], '.؛', true);
    const lead = cut && text(cut[1]).endsWith('؟') ? cut : null;
    if (lead && text(lead[0])) keep.push(lead[0]);
    more.push([trimStart(lead ? lead[1] : parts[0]), parts[1]]);
  }
  return { a: keep, more };
}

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
          const all = paras(b.answer);
          if (all.length) all[0] = dropLead(all[0], /^الجواب:$/);
          const { a, more } = followUps(all);
          items.push({ ...base, id: `${b.id}`, kind: 'think', q: paras(b.body), a });
          more.forEach(([q2, a2], j) => items.push({ ...base, id: `${b.id}-f${j + 1}`, kind: 'think', q: [q2], a: [a2] }));
        }
        if (b.type !== 'think') {
          paras(b.body).forEach((line, k) => {
            if (!Q_PREFIX.test(inlineText(line))) return;
            const parts = splitArrow(line);
            if (!parts) return;
            const [q, a] = moveQuestionTail(dropLead(parts[0], Q_PREFIX), parts[1]);
            const { a: rest, more } = followUps([a]);
            items.push({ ...base, id: `${b.id}-q${k}`, kind: 'quick', q: [q], a: rest });
            more.forEach(([q2, a2], j) => items.push({ ...base, id: `${b.id}-q${k}-f${j + 1}`, kind: 'quick', q: [q2], a: [a2] }));
          });
        }
      }
    }
  }
  // questions that need context outside their chapter (answers unchanged)
  for (const x of items) if (SELFTEST_CONTEXT[x.id]) x.q = [parseInline(SELFTEST_CONTEXT[x.id])];
  return (cache = items);
}
