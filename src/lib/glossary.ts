import { getChapters, getDoc } from './content';
import { inlineText, parseInline } from './parser/inline';
import type { Block, Inline } from './parser/types';
import { ADDITIONS, SPLITS, type ExtraTerm } from '../data/glossary-extra';

export interface GlossaryEntry {
  id: string;
  en: string;
  ar: string;
  def: string;
  chapter: 1 | 2 | 3;
  /** Section where the term is introduced (a `term` box or its first {{…}} use). */
  section?: string;
  sectionTitle?: string;
  /** a part of a combined review row (its `en`), from src/data/glossary-extra.ts */
  group?: string;
  /** an addition beyond table «ب», from src/data/glossary-extra.ts */
  extra?: boolean;
  /** 'example': the section gives an example, not a definition; 'nearest': closest description, no explicit definition */
  note?: 'example' | 'nearest';
}

export interface Comparison { id: string; pair: Inline[]; labels: [Inline[], Inline[]]; first: Inline[]; second: Inline[] }

function tableAfterHeading(prefix: string) {
  const sec = getDoc('90_review.md').sections.find((s) => s.titleRaw.startsWith(prefix));
  const t = sec?.blocks.find((b): b is Extract<Block, { k: 'table' }> => b.k === 'table');
  if (!t) throw new Error(`90_review.md: no table in section "${prefix}"`);
  return t;
}

const keysOf = (en: string) =>
  en.split(/\s*\/\s*/)
    .flatMap((part) => {
      const m = part.match(/^(.*?)\s*\((.+)\)$/);
      return m ? [m[1], m[2]] : [part];
    })
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length > 1);

function termsIn(nodes: Inline[]): string[] {
  return nodes.flatMap((n) => (n.t === 'term' ? [n.v.toLowerCase()] : n.t === 'bold' ? termsIn(n.c) : []));
}

/** Index: for each section, the {{terms}} it uses and the titles of its `term` boxes. */
function sectionIndex() {
  return getChapters().flatMap((c) =>
    c.sections.map((s) => {
      const used: string[] = [];
      const boxed: string[] = [];
      const walk = (bs: Block[]) => bs.forEach((b) => {
        if (b.k === 'p' || b.k === 'h') used.push(...termsIn(b.text));
        if (b.k === 'ul' || b.k === 'ol') b.items.forEach((i) => { used.push(...termsIn(i.text)); i.sub.forEach((x) => used.push(...termsIn(x))); });
        if (b.k === 'table') [...b.head, ...b.rows.flat()].forEach((x) => used.push(...termsIn(x)));
        if (b.k === 'box') {
          if (b.type === 'term' && b.title) boxed.push(inlineText(b.title).toLowerCase());
          walk(b.body);
        }
      });
      walk(s.blocks);
      return { chapter: c.n, num: s.num!, title: s.titleRaw.replace(/\*\*/g, ''), used, boxed };
    }),
  );
}

/** Terms whose teaching section can't be found from {{…}} usage (checked by hand against the content). */
const HOME_OVERRIDES: Record<string, string> = {
  'Middle-of-the-Road': '3.10',               // «استراتيجية منتصف الطريق»
  'Project Scope': '3.13',                    // «تحديد نطاق التنفيذ» in phase 1
  'Patch / Upgrade': '3.17',                  // compare box «التصحيح Patch مقابل الترقية Upgrade»
  'Software Installation / Implementation': '3.38', // «الفرق بين التثبيت والتنفيذ»
};

let cache: GlossaryEntry[] | null = null;

export function getGlossary(): GlossaryEntry[] {
  if (cache) return cache;
  const idx = sectionIndex();
  const table = tableAfterHeading('ب.');
  let prevChapter: 1 | 2 | 3 = 1;
  const rows: GlossaryEntry[] = table.rows.map((r, i) => {
    const en = inlineText(r[0]);
    const keys = keysOf(en);
    const hit = (list: string[]) => list.some((t) => keys.some((k) => t === k || t.split(/\s*[/(),]\s*/).includes(k)));
    const inTitle = (s: (typeof idx)[number]) => keys.some((k) => new RegExp(`(^|[^a-z])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`, 'i').test(s.title));
    // 3.1 is the chapter's term overview table: use it only when nothing teaches the term
    const OVERVIEW = '3.1';
    const home =
      idx.find((s) => s.num === HOME_OVERRIDES[en]) ??
      idx.find((s) => hit(s.boxed)) ??
      idx.find((s) => s.num !== OVERVIEW && inTitle(s)) ??
      idx.find((s) => s.num !== OVERVIEW && hit(s.used)) ??
      idx.find((s) => hit(s.used));
    const chapter = (home?.chapter ?? prevChapter) as 1 | 2 | 3;
    prevChapter = chapter;
    return {
      id: `g${i + 1}`,
      en,
      ar: inlineText(r[1]),
      def: inlineText(r[2]),
      chapter,
      section: home?.num,
      sectionTitle: home?.title,
    };
  });
  // combined rows are followed by their parts; additions come after table «ب», in section order
  const fromExtra = (t: ExtraTerm, id: string): GlossaryEntry => {
    const s = idx.find((x) => x.num === t.section);
    if (!s) throw new Error(`glossary-extra: section ${t.section} (${t.en}) not found`);
    return { id, en: t.en, ar: t.ar, def: t.def, chapter: s.chapter as 1 | 2 | 3, section: s.num, sectionTitle: s.title, note: t.note };
  };
  const num = (s: string) => s.split('.').map(Number);
  const additions = [...ADDITIONS].sort((a, b) => num(a.section)[0] - num(b.section)[0] || num(a.section)[1] - num(b.section)[1]);
  cache = [
    ...rows.flatMap((e) => [e, ...(SPLITS[e.en] ?? []).map((t, k) => ({ ...fromExtra(t, `${e.id}-${k + 1}`), group: e.en }))]),
    ...additions.map((t, k) => ({ ...fromExtra(t, `x${k + 1}`), extra: true })),
  ];
  return cache;
}

/** Flashcards: every glossary term, with combined rows replaced by their separate parts. */
export function getDeck(): GlossaryEntry[] {
  return getGlossary().filter((e) => !SPLITS[e.en]);
}

export function getComparisons(): Comparison[] {
  const table = tableAfterHeading('ج.');
  return table.rows.map((r, i) => {
    const pair = inlineText(r[0]);
    const parts = pair.split(' مقابل ');
    return {
      id: `c${i + 1}`,
      pair: r[0],
      labels: [parseInline(parts[0]), parseInline(parts.slice(1).join(' / '))],
      first: r[1],
      second: r[2],
    };
  });
}
