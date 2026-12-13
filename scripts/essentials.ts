/**
 * The «essentials» of a content file: what condensing must never drop. Wording is free; these are not.
 *  - heading: every numbered section title (## …)
 *  - term:    every English term ({{…}}) and Latin run
 *  - number:  every number
 *  - item:    the label of every list item / step, and the header and first-column cells of every table
 *  - def:     the title of every «المصطلح الأكاديمي» (term) box
 * Story, analogy and extra boxes are scenery, not course content: they are skipped.
 *
 * `npx tsx scripts/essentials.ts --baseline` freezes the current content into scripts/essentials-baseline.json;
 * scripts/coverage-check.ts then checks that baseline against the built pages.
 */
import fs from 'node:fs';
import { loadDocs } from '../src/lib/content';
import { inlineText } from '../src/lib/parser/inline';
import type { Block, Doc, Inline } from '../src/lib/parser/types';

export type EssentialKind = 'heading' | 'term' | 'number' | 'item' | 'def';
export interface Essential { kind: EssentialKind; text: string; where: string }

export const BASELINE_FILE = 'scripts/essentials-baseline.json';
/** The exam files are not condensed: coverage-check keeps its literal check for them. */
export const LITERAL_FILES = ['95_exam.md', '96_exam_4_6.md', '97_exam_4_6_key.md'];
const SCENERY = ['story', 'analogy', 'extra'];
const MAX_LABEL_WORDS = 8;

/** Comparison key: no diacritics, tatweel, punctuation or spaces; one alef, one ya, ta marbuta = ha. */
export const fold = (s: string) =>
  s.toLowerCase()
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[\s«»"'“”‘’()[\]،,:;؛.\-–—/…!?؟]+/g, '');

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

function termsOf(nodes: Inline[]): string[] {
  return nodes.flatMap((n) => (n.t === 'term' || n.t === 'ltr' ? [n.v] : n.t === 'bold' ? termsOf(n.c) : []));
}

/** The label of a list item: its leading bold, or the text before its first colon. */
function labelOf(nodes: Inline[]): string | null {
  const first = nodes.find((n) => !(n.t === 'text' && !n.v.trim()));
  if (first?.t === 'bold') {
    const t = inlineText(first.c).replace(/[:：]\s*$/, '').trim();
    return t && words(t) <= MAX_LABEL_WORDS ? t : null;
  }
  const t = inlineText(nodes);
  const i = t.search(/[:：]/);
  if (i > 0 && words(t.slice(0, i)) <= MAX_LABEL_WORDS) return t.slice(0, i).trim();
  return null;
}

export function essentialsOf(doc: Doc): Essential[] {
  const out: Essential[] = [];
  const push = (kind: EssentialKind, text: string, where: string) => { if (fold(text)) out.push({ kind, text: text.trim(), where }); };
  const inline = (nodes: Inline[], where: string) => {
    for (const t of termsOf(nodes)) push('term', t, where);
    for (const n of inlineText(nodes).match(/\d[\d,.]*\d|\d/g) ?? []) push('number', n, where);
  };
  const walk = (bs: Block[], where: string) => {
    for (const b of bs) {
      switch (b.k) {
        case 'h': inline(b.text, where); break;
        case 'p': inline(b.text, where); break;
        case 'ul': case 'ol':
          for (const it of b.items) {
            inline(it.text, where);
            it.sub.forEach((s) => inline(s, where));
            const label = labelOf(it.text);
            if (label) push('item', label, where);
          }
          break;
        case 'table':
          b.head.forEach((c) => { inline(c, where); if (words(inlineText(c)) <= MAX_LABEL_WORDS) push('item', inlineText(c), where); });
          b.rows.forEach((r) => r.forEach((c, i) => {
            inline(c, where);
            if (i === 0 && words(inlineText(c)) <= MAX_LABEL_WORDS) push('item', inlineText(c), where);
          }));
          break;
        case 'box':
          if (SCENERY.includes(b.type)) break;
          if (b.title) { inline(b.title, where); if (b.type === 'term') push('def', inlineText(b.title), where); }
          walk(b.body, where);
          if (b.answer) walk(b.answer, where);
          break;
      }
    }
  };
  walk(doc.lead, 'lead');
  for (const s of doc.sections) {
    const where = s.num ?? s.titleRaw;
    if (s.num) push('heading', inlineText(s.title), where);
    walk(s.blocks, where);
  }
  // one entry per (kind, text) per file is enough: the check is page-wide
  const seen = new Set<string>();
  return out.filter((e) => { const k = `${e.kind}|${fold(e.text)}`; return seen.has(k) ? false : (seen.add(k), true); });
}

export type Baseline = Record<string, Essential[]>;

/**
 * Quick check while editing (no build): `tsx scripts/essentials.ts --check 3` looks for chapter 3's baseline
 * essentials in the chapter's Markdown. coverage-check (against the built page) stays the real check.
 */
if (process.argv.includes('--check')) {
  const { RENAMES } = await import('./essentials-renames');
  const ch = process.argv[process.argv.indexOf('--check') + 1];
  const base = JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8')) as Baseline;
  const docs = loadDocs().filter((d) => d.file.startsWith(ch));
  const hay = fold(docs.map((d) => fs.readFileSync(`site-kit/content/${d.file}`, 'utf8')).join('\n').replace(/\*\*|\{\{|\}\}/g, ''));
  let miss = 0;
  for (const [file, es] of Object.entries(base).filter(([f]) => f.startsWith(ch))) {
    for (const e of es) {
      const alt = RENAMES[file]?.[e.text];
      if (hay.includes(fold(e.text)) || (typeof alt === 'object' && e.kind === 'item') || (typeof alt === 'string' && hay.includes(fold(alt)))) continue;
      miss++;
      console.log(`${file} ${e.where} [${e.kind}] ${e.text}`);
    }
  }
  console.log(`${miss} missing`);
}

if (process.argv.includes('--baseline')) {
  if (fs.existsSync(BASELINE_FILE) && !process.argv.includes('--force')) {
    console.error(`${BASELINE_FILE} exists; it is the frozen pre-condensing record. Pass --force to overwrite.`);
    process.exit(1);
  }
  const base: Baseline = {};
  for (const d of loadDocs()) if (!LITERAL_FILES.includes(d.file)) base[d.file] = essentialsOf(d);
  fs.writeFileSync(BASELINE_FILE, JSON.stringify(base, null, 1) + '\n', 'utf8');
  const counts = Object.entries(base).map(([f, es]) => `${f}: ${es.length}`);
  console.log(counts.join('\n'));
}
