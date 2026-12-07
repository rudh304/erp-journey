import { getChapters, getDoc } from './content';
import { inlineText, parseInline } from './parser/inline';
import type { Block, Inline } from './parser/types';
import { ADDITIONS, SPLITS, type ExtraTerm } from '../data/glossary-extra';
import { NOT_DUPLICATES, PREFER_LATER } from '../data/glossary-dedupe';

export interface GlossaryEntry {
  id: string;
  en: string;
  ar: string;
  def: string;
  /** The chapter of the section that teaches the term (used by the chapter filter). */
  chapter: number;
  /** Every chapter whose text uses the term («يرد في الفصول 3 و4»). */
  chapters: number[];
  /** Section where the term is introduced (a `term` box or its first {{…}} use). */
  section?: string;
  sectionTitle?: string;
  /** a part of a combined review row (its `en`), from src/data/glossary-extra.ts */
  group?: string;
  /** an addition beyond the «ب» tables, from src/data/glossary-extra.ts */
  extra?: boolean;
  /** 'example': the section gives an example, not a definition; 'nearest': closest description, no explicit definition */
  note?: 'example' | 'nearest';
  /** marked «(مصطلح إضافي للتوضيح)» in 92_review_4_6.md */
  illustrative?: boolean;
  /** the other table's Arabic name, when a merged twin used a different one */
  arAlso?: string;
  /** which review table the row comes from */
  from?: '90' | '92';
}

export interface Comparison { id: string; set: 1 | 2; pair: Inline[]; labels: [Inline[], Inline[]]; first: Inline[]; second: Inline[] }

/** The review files: chapters 1–3 and chapters 4–6. */
const REVIEWS = [{ file: '90_review.md', set: 1 as const }, { file: '92_review_4_6.md', set: 2 as const }];

function tableAfterHeading(file: string, prefix: string) {
  const sec = getDoc(file).sections.find((s) => s.titleRaw.startsWith(prefix));
  const t = sec?.blocks.find((b): b is Extract<Block, { k: 'table' }> => b.k === 'table');
  if (!t) throw new Error(`${file}: no table in section "${prefix}"`);
  return t;
}

/** Lower-case lookup keys of an English term: «RFB — Request for Bid» → rfb, request for bid. */
export const keysOf = (en: string) =>
  en.split(/\s*(?:\/|—)\s*/)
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
      return { chapter: c.n as number, num: s.num!, title: s.titleRaw.replace(/\*\*/g, ''), used, boxed };
    }),
  );
}
type Idx = ReturnType<typeof sectionIndex>;

/** Terms whose teaching section can't be found from {{…}} usage (checked by hand against the content). */
const HOME_OVERRIDES: Record<string, string> = {
  'Middle-of-the-Road': '3.10',               // «استراتيجية منتصف الطريق»
  'Project Scope': '3.13',                    // «تحديد نطاق التنفيذ» in phase 1
  'Patch / Upgrade': '3.17',                  // compare box «التصحيح Patch مقابل الترقية Upgrade»
  'Software Installation / Implementation': '3.38', // «الفرق بين التثبيت والتنفيذ»
  'Market Share': '4.15',                     // «مقارنة الانتشار والحصة السوقية» (illustrative term)
  'White-collar crime': '4.27',               // «جرائم ذوي الياقات البيضاء» (illustrative term)
};

/** Sections that only list the chapter's terms in a table (3.1, and 4.1, 5.1, 6.1 in phase two). */
const OVERVIEWS = ['3.1', '4.1', '5.1', '6.1'];

const hitter = (en: string) => {
  const keys = keysOf(en);
  const hit = (list: string[]) => list.some((t) => keys.some((k) => t === k || t.split(/\s*[/(),—]\s*/).includes(k)));
  const inTitle = (s: Idx[number]) => keys.some((k) => new RegExp(`(^|[^a-z])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`, 'i').test(s.title));
  return { hit, inTitle };
};

/** The section that teaches a term; `scope` limits the search to some chapters first. */
function homeOf(idx: Idx, en: string, scope?: (c: number) => boolean) {
  const { hit, inTitle } = hitter(en);
  const pool = scope ? idx.filter((s) => scope(s.chapter)) : idx;
  // the chapters' term overview tables: use them only when nothing teaches the term
  const overview = (s: Idx[number]) => OVERVIEWS.includes(s.num);
  return (
    pool.find((s) => s.num === HOME_OVERRIDES[en]) ??
    pool.find((s) => hit(s.boxed)) ??
    pool.find((s) => !overview(s) && inTitle(s)) ??
    pool.find((s) => !overview(s) && hit(s.used)) ??
    pool.find((s) => hit(s.used))
  );
}

/** Every chapter whose sections use the term. */
function chaptersOf(idx: Idx, en: string, home?: number): number[] {
  const { hit } = hitter(en);
  const set = new Set(idx.filter((s) => hit(s.used) || hit(s.boxed)).map((s) => s.chapter));
  if (home) set.add(home);
  return [...set].sort((a, b) => a - b);
}

/** Definitions dropped when two tables define the same term (shown once; see glossary-dedupe.ts). */
export interface MergedAway { file: string; en: string; def: string; keptIn: string }

let cache: { entries: GlossaryEntry[]; merged: MergedAway[] } | null = null;

function build() {
  if (cache) return cache;
  const idx = sectionIndex();
  const merged: MergedAway[] = [];

  // table «ب» of 90_review.md: English | Arabic | definition
  let prevChapter = 1;
  const rows90: GlossaryEntry[] = tableAfterHeading('90_review.md', 'ب.').rows.map((r, i) => {
    const en = inlineText(r[0]);
    const home = homeOf(idx, en);
    const chapter = home?.chapter ?? prevChapter;
    prevChapter = chapter;
    return { id: `g${i + 1}`, en, ar: inlineText(r[1]), def: inlineText(r[2]), chapter, chapters: chaptersOf(idx, en, chapter), section: home?.num, sectionTitle: home?.title, from: '90' };
  });

  // combined rows are followed by their parts; additions come after the tables, in section order
  const fromExtra = (t: ExtraTerm, id: string): GlossaryEntry => {
    const s = idx.find((x) => x.num === t.section);
    if (!s) throw new Error(`glossary-extra: section ${t.section} (${t.en}) not found`);
    return { id, en: t.en, ar: t.ar, def: t.def, chapter: s.chapter, chapters: chaptersOf(idx, t.en, s.chapter), section: s.num, sectionTitle: s.title, note: t.note };
  };
  const num = (s: string) => s.split('.').map(Number);
  const additions = [...ADDITIONS]
    .sort((a, b) => num(a.section)[0] - num(b.section)[0] || num(a.section)[1] - num(b.section)[1])
    .map((t, k) => ({ ...fromExtra(t, `x${k + 1}`), extra: true }));

  // table «ب» of 92_review_4_6.md: Arabic | English (maybe «(مصطلح إضافي للتوضيح)») | definition
  const earlier = [...rows90, ...additions];
  const rows92: GlossaryEntry[] = [];
  tableAfterHeading('92_review_4_6.md', 'ب.').rows.forEach((r, i) => {
    const enCell = inlineText(r[1]);
    const en = (r[1].find((n) => n.t === 'term') as { v: string } | undefined)?.v ?? enCell;
    const home = homeOf(idx, en, (c) => c >= 4) ?? homeOf(idx, en);
    const entry: GlossaryEntry = {
      id: `h${i + 1}`, en, ar: inlineText(r[0]), def: inlineText(r[2]),
      chapter: home?.chapter ?? 4, chapters: chaptersOf(idx, en, home?.chapter ?? 4), section: home?.num, sectionTitle: home?.title,
      illustrative: /مصطلح إضافي للتوضيح/.test(enCell), from: '92',
    };
    const keys = keysOf(en);
    const twin = NOT_DUPLICATES.includes(en) ? undefined : earlier.find((e) => keysOf(e.en).some((k) => keys.includes(k)));
    if (!twin) { rows92.push(entry); return; }
    const chapters = [...new Set([...twin.chapters, ...entry.chapters])].sort((a, b) => a - b);
    if (entry.ar !== twin.ar) twin.arAlso = PREFER_LATER.includes(en) ? twin.ar : entry.ar;
    if (PREFER_LATER.includes(en)) {
      merged.push({ file: twin.from === '90' ? '90_review.md' : 'glossary-extra', en: twin.en, def: twin.def, keptIn: '92_review_4_6.md' });
      Object.assign(twin, { ar: entry.ar, def: entry.def, section: entry.section, sectionTitle: entry.sectionTitle, chapter: entry.chapter, chapters, note: undefined });
    } else {
      merged.push({ file: '92_review_4_6.md', en, def: entry.def, keptIn: twin.from === '90' ? '90_review.md' : 'glossary-extra' });
      twin.chapters = chapters;
    }
  });

  const entries = [
    ...rows90.flatMap((e) => [e, ...(SPLITS[e.en] ?? []).map((t, k) => ({ ...fromExtra(t, `${e.id}-${k + 1}`), group: e.en }))]),
    ...rows92,
    ...additions,
  ];
  cache = { entries, merged };
  return cache;
}

export const getGlossary = (): GlossaryEntry[] => build().entries;
/** The definitions that were not kept when two tables define the same term (for the coverage report). */
export const getMergedAway = (): MergedAway[] => build().merged;

/** Flashcards: every glossary term, with combined rows replaced by their separate parts. */
export function getDeck(): GlossaryEntry[] {
  return getGlossary().filter((e) => !SPLITS[e.en]);
}

/** Table «ج» of both review files: 20 comparisons for chapters 1–3, 28 for chapters 4–6. */
export function getComparisons(): Comparison[] {
  return REVIEWS.flatMap(({ file, set }) =>
    tableAfterHeading(file, 'ج.').rows.map((r, i) => {
      const pair = inlineText(r[0]);
      const parts = pair.split(/ مقابل | × /);
      return {
        id: `c${set === 1 ? '' : '2-'}${i + 1}`,
        set,
        pair: r[0],
        labels: [parseInline(parts[0]), parseInline(parts.slice(1).join(' / '))] as [Inline[], Inline[]],
        first: r[1],
        second: r[2],
      };
    }),
  );
}
