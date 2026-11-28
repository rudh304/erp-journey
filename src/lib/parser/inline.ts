import type { Inline } from './types';

/**
 * A run of Latin letters / Western digits (plus the punctuation that lives inside
 * identifiers and calculations). Such runs are isolated with `dir="ltr"` so that
 * "SO-2026-025", "4,645 + 810 = 5,455" or "MRP II" never get reordered by the
 * bidi algorithm inside an Arabic sentence.
 */
// "←" and "•" stay outside runs: in RTL text "A ← B" must read A first, from the right.
const LTR_RUN = /[A-Za-z0-9][A-Za-z0-9 .,:/+\-−×=()%&'’_#]*/g;
const CALC = /[=×+−]/;
const TRAIL = /[\s.,:(\-/•←+=×−]+$/u;

const count = (s: string, ch: string) => s.split(ch).length - 1;

function trimRun(run: string): string {
  let r = run.replace(TRAIL, '');
  for (;;) {
    if (r.endsWith(')') && count(r, '(') < count(r, ')')) {
      r = r.slice(0, -1).replace(TRAIL, ''); // unbalanced closing parenthesis
    } else if (count(r, '(') > count(r, ')')) {
      r = r.slice(0, r.lastIndexOf('(')).replace(TRAIL, ''); // "Stabilization (90 يومًا)": the "(" belongs to the Arabic
    } else break;
  }
  return r;
}

/** Split plain text into text / ltr nodes. */
export function splitLtr(s: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  const re = new RegExp(LTR_RUN.source, 'g');
  for (let m = re.exec(s); m; m = re.exec(s)) {
    const run = trimRun(m[0]);
    const start = m.index;
    re.lastIndex = start + Math.max(run.length, 1); // rescan whatever trimming gave back
    if (!run) continue;
    if (start > last) out.push({ t: 'text', v: s.slice(last, start) });
    const node: Inline = { t: 'ltr', v: run };
    if (CALC.test(run) && /\d/.test(run)) node.calc = true;
    out.push(node);
    last = start + run.length;
  }
  if (last < s.length) out.push({ t: 'text', v: s.slice(last) });
  return out;
}

/** Parse `**bold**` and `{{English Term}}` (bold may contain terms). */
export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  let buf = '';
  const flush = () => {
    if (buf) out.push(...splitLtr(buf));
    buf = '';
  };
  let i = 0;
  while (i < s.length) {
    if (s.startsWith('{{', i)) {
      const end = s.indexOf('}}', i + 2);
      if (end !== -1) {
        flush();
        out.push({ t: 'term', v: s.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }
    if (s.startsWith('**', i)) {
      const end = s.indexOf('**', i + 2);
      if (end !== -1) {
        flush();
        out.push({ t: 'bold', c: parseInline(s.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    buf += s[i];
    i++;
  }
  flush();
  return out;
}

/** Plain text of inline nodes (terms keep their text, markup removed). */
export function inlineText(nodes: Inline[]): string {
  return nodes
    .map((n) => (n.t === 'bold' ? inlineText(n.c) : n.v))
    .join('');
}

/** Strip the markdown-ish markup from a raw line. */
export function stripMarkup(s: string): string {
  return inlineText(parseInline(s));
}

/**
 * Plain-text twin of splitLtr for places that cannot hold markup (<title>, attributes, aria labels,
 * strings handed to islands): Latin runs are wrapped in Unicode isolates (LRI … PDI) so
 * "MRP II" never turns into "II MRP" inside Arabic text.
 */
export function isolateLtr(s: string): string {
  return splitLtr(stripMarkup(s)).map((n) => (n.t === 'ltr' ? `\u2066${n.v}\u2069` : inlineText([n]))).join('');
}
