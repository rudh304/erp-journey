/**
 * Coverage check against the built site (dist/). Each content file is checked against the page(s)
 * that are meant to show it.
 *  - Chapters, reviews and intro: the essentials frozen before condensing (scripts/essentials.ts) —
 *    section names, English terms, numbers, list/table items, definitions — must be on the page.
 *    Wording is free; a deliberate rename is listed in scripts/essentials-renames.ts.
 *  - Exam files (not condensed): every heading, paragraph, list item, table cell, box title, term
 *    and number, literally; comparison ignores whitespace and markup (`**`, `{{ }}`), nothing else.
 *
 * Usage: tsx scripts/coverage-check.ts   (after `astro build`)
 * Writes coverage-report.md and exits non-zero if anything is missing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadDocs } from '../src/lib/content';
import { inlineText } from '../src/lib/parser/inline';
import { getExam, getPartTitles, toPublic } from '../src/lib/exam';
import { getMergedAway } from '../src/lib/glossary';
import type { Block, Doc, Inline } from '../src/lib/parser/types';
import { BASELINE_FILE, LITERAL_FILES, fold as foldEss, type Baseline } from './essentials';
import { RENAMES } from './essentials-renames';

const DIST = path.resolve('dist');

/** Which built pages must contain each content file. */
const PAGES: Record<string, string[]> = {
  '00_intro.md': ['intro/index.html'],
  // the review page links to the glossary and comparisons for tables ب and ج instead of repeating them
  '90_review.md': ['review/index.html', 'glossary/index.html', 'compare/index.html'],
  '92_review_4_6.md': ['review/index.html', 'glossary/index.html', 'compare/index.html'],
  // the exam: its page, plus the questions/options/matching tables that the interactive exam renders (see examText)
  '95_exam.md': ['exam/index.html'],
  '96_exam_4_6.md': ['exam/index.html'],
};

/**
 * Never rendered (agreed): 97_exam_4_6_key.md is the confidential answer key of the chapters 4–6
 * exam. It is moved into src/data/exam-answers-4-6.json and served only per question, after answering.
 */
const SECRET_FILES = ['97_exam_4_6_key.md'];
const pagesFor = (file: string) => PAGES[file] ?? [`chapter/${file[0]}/index.html`];

/**
 * Content intentionally not rendered (agreed): the paper version's parts of 95_exam.md, which the
 * interactive exam replaces — the original «طريقة استخدام الاختبار» box (answer on paper, send in the
 * chat), the «ورقة الإجابة» section (its heading and empty grid) and the «بعد أن تنتهي» box.
 */
const PAPER_ONLY_BOXES = ['طريقة استخدام الاختبار', 'بعد أن تنتهي'];
const EXCLUDED_SECTION = (file: string, sectionTitle: string) => file === '95_exam.md' && sectionTitle === 'ورقة الإجابة';
/**
 * Merged glossary twins (agreed): a term defined in both review tables is shown once, with one
 * definition (src/data/glossary-dedupe.ts); the other definition cell is not rendered.
 */
const MERGED = getMergedAway();
const mergedCell = (file: string, text: string) => MERGED.some((m) => m.file === file && m.def === text);

/** 96_exam_4_6.md opens with two «> …» lines for authors (questions only; the key is in another file). */
const AUTHOR_NOTE = (file: string, b: Block) => file === '96_exam_4_6.md' && b.k === 'p' && b.raw.startsWith('>');

const EXCLUDED = (file: string, sectionTitle: string, b: Block) =>
  EXCLUDED_SECTION(file, sectionTitle) || AUTHOR_NOTE(file, b) ||
  (file === '95_exam.md' && b.k === 'box' && !!b.title && PAPER_ONLY_BOXES.includes(inlineText(b.title).trim()));

/** Everything the interactive exam renders from its data: questions, options (with their letters), matching tables, part headings. */
function examText(): string {
  const lines: string[] = [...Object.values(getPartTitles(1)), ...Object.values(getPartTitles(2))];
  for (const q of getExam().questions.map(toPublic)) {
    switch (q.part) {
      case 'mcq': lines.push(inlineText(q.text), ...q.options.map((o) => `${o.letter}) ${inlineText(o.text)}`)); break;
      case 'match':
        lines.push(inlineText(q.title), inlineText(q.headNum), inlineText(q.headLeft), inlineText(q.headLetter), inlineText(q.headRight));
        q.left.forEach((l) => lines.push(l.n, inlineText(l.text)));
        q.right.forEach((r) => lines.push(r.letter, inlineText(r.text)));
        // chapters 4–6 write each side on one line: «(1) … (2) …» and «(أ) … (ب) …»
        if (q.set === 2) {
          lines.push(q.left.map((l) => `(${l.n}) ${inlineText(l.text)}`).join(' '));
          lines.push(q.right.map((r) => `(${r.letter}) ${inlineText(r.text)}`).join(' '));
        }
        break;
      default: lines.push(inlineText(q.text));
    }
  }
  return norm(lines.join('\n'));
}

const norm = (s: string) => s.replace(/\s+/g, '');

function decode(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function rawPageText(rel: string): string | null {
  const f = path.join(DIST, rel);
  if (!fs.existsSync(f)) return null;
  const html = fs.readFileSync(f, 'utf8')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, '');
  return decode(html);
}

function pageText(rel: string): string | null {
  const t = rawPageText(rel);
  return t === null ? null : norm(t);
}

type Unit = { kind: 'heading' | 'text' | 'cell' | 'term' | 'number'; text: string; where: string };

function termsOf(nodes: Inline[]): string[] {
  return nodes.flatMap((n) => (n.t === 'term' ? [n.v] : n.t === 'bold' ? termsOf(n.c) : []));
}

function units(doc: Doc): Unit[] {
  const out: Unit[] = [];
  const file = doc.file;
  const add = (kind: Unit['kind'], nodes: Inline[], where: string) => {
    const t = inlineText(nodes).trim();
    if (!t) return;
    out.push({ kind, text: t, where });
    for (const term of termsOf(nodes)) out.push({ kind: 'term', text: term, where });
    for (const num of t.match(/\d[\d,.]*\d|\d/g) ?? []) out.push({ kind: 'number', text: num, where });
  };
  const walk = (bs: Block[], where: string) => {
    for (const b of bs) {
      switch (b.k) {
        case 'h': add('heading', b.text, where); break;
        case 'p': add('text', b.text, where); break;
        case 'ul': case 'ol':
          b.items.forEach((it) => { add('text', it.text, where); it.sub.forEach((s) => add('text', s, where)); });
          break;
        case 'table':
          b.head.forEach((c) => add('cell', c, where));
          b.rows.flat().filter((c) => !mergedCell(file, inlineText(c).trim())).forEach((c) => add('cell', c, where));
          break;
        case 'box':
          if (b.title) add('heading', b.title, `${where} [${b.type}]`);
          walk(b.body, `${where} [${b.type}]`);
          if (b.answer) walk(b.answer, `${where} [${b.type} answer]`);
          break;
      }
    }
  };
  if (doc.title) add('heading', doc.title, 'title');
  walk(doc.lead.filter((b) => !EXCLUDED(doc.file, '', b)), 'lead');
  for (const s of doc.sections) {
    const where = s.num ?? s.titleRaw;
    if (EXCLUDED_SECTION(doc.file, s.titleRaw)) continue;
    add('heading', s.title, where);
    walk(s.blocks.filter((b) => !EXCLUDED(doc.file, s.titleRaw, b)), where);
  }
  return out;
}

const report: string[] = [
  '# تقرير التغطية', '', `تاريخ: ${new Date().toISOString()}`, '',
  `> **المستثنى بالاتفاق (المسرد المدمج):** تعريف المصطلح المكرر بين جدولي المصطلحات يظهر مرة واحدة؛ التعريف غير المعروض: ${MERGED.map((m) => `${m.en} (${m.file})`).join('، ')}.`,
  '',
  '> **المستثنى بالاتفاق (السرّي):** `97_exam_4_6_key.md` مفتاح إجابات الفصول 4–6، لا يُعرض للطالب؛ نُقل إلى `src/data/exam-answers-4-6.json` ويُقدَّم سؤالًا سؤالًا بعد الإجابة فقط. وفي `96_exam_4_6.md` يُستثنى السطران الافتتاحيان «> …» الموجّهان للمؤلف.',
  '',
  '> **المستثنى بالاتفاق** (النسخة الورقية من الاختبار، يحلّ محلها الاختبار التفاعلي في `/exam/`): في `95_exam.md` فقط، مربع «طريقة استخدام الاختبار» الأصلي (الإجابة في الورقة والإرسال في المحادثة)، وقسم «ورقة الإجابة» بعنوانه وجدوله الفارغ، ومربع «بعد أن تنتهي». أسئلة الاختبار وخياراته وجداول التوصيل وعناوين أقسامه تُحتسب من بيانات الاختبار التفاعلي.',
  '',
];
const rows: string[] = ['|الملف|الصفحة|العناوين|الفقرات والنقاط|خلايا الجداول|المصطلحات|الأرقام|النسبة|', '|---|---|---|---|---|---|---|---|'];
const missing: string[] = [];
let allTotal = 0;
let allFound = 0;

/* Exam files: every unit, literally. */
for (const doc of loadDocs()) {
  if (SECRET_FILES.includes(doc.file) || !LITERAL_FILES.includes(doc.file)) continue;
  const pages = pagesFor(doc.file);
  const texts = pages.map(pageText);
  const available = texts.filter((t): t is string => t !== null);
  const hay = available.join('\n') + (doc.file === '95_exam.md' || doc.file === '96_exam_4_6.md' ? `\n${examText()}` : '');
  const us = units(doc);
  const byKind: Record<string, [number, number]> = {};
  let found = 0;
  for (const u of us) {
    const ok = available.length > 0 && hay.includes(norm(u.text));
    byKind[u.kind] ??= [0, 0];
    byKind[u.kind][1]++;
    if (ok) { byKind[u.kind][0]++; found++; } else missing.push(`- \`${doc.file}\` (${u.where}) [${u.kind}]: ${u.text.slice(0, 120)}`);
  }
  allTotal += us.length;
  allFound += found;
  const cell = (k: string) => (byKind[k] ? `${byKind[k][0]}/${byKind[k][1]}` : '—');
  const pct = us.length ? ((found / us.length) * 100).toFixed(1) : '100.0';
  const pageNote = available.length ? pages.filter((_, i) => texts[i] !== null).join('، ') : `غير مبنية بعد (${pages.join('، ')})`;
  rows.push(`|${doc.file}|${pageNote}|${cell('heading')}|${cell('text')}|${cell('cell')}|${cell('term')}|${cell('number')}|${pct}%|`);
}

/* Condensed files: every essential frozen before condensing must be on the file's page(s). */
const baseline = JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8')) as Baseline;
const essRows: string[] = ['|الملف|أسماء الأقسام|المصطلحات|الأرقام|عناصر القوائم والجداول|التعريفات|النسبة|', '|---|---|---|---|---|---|---|'];
const renamed: string[] = [];
for (const [file, es] of Object.entries(baseline)) {
  const hay = pagesFor(file).map(rawPageText).filter((t): t is string => t !== null).map(foldEss).join('\n');
  const byKind: Record<string, [number, number]> = {};
  let found = 0;
  for (const e of es) {
    const alt = RENAMES[file]?.[e.text];
    const direct = !!hay && hay.includes(foldEss(e.text));
    const dropped = !direct && typeof alt === 'object';
    const ok = direct || dropped || (!!hay && typeof alt === 'string' && hay.includes(foldEss(alt)));
    if (ok && !direct) renamed.push(`- \`${file}\` (${e.where}): «${e.text}» ← ${typeof alt === 'object' ? `حُذف عمدًا: ${alt.dropped}` : `«${alt}»`}`);
    byKind[e.kind] ??= [0, 0];
    byKind[e.kind][1]++;
    if (ok) { byKind[e.kind][0]++; found++; } else missing.push(`- \`${file}\` (${e.where}) [${e.kind}]: ${e.text.slice(0, 120)}`);
  }
  allTotal += es.length;
  allFound += found;
  const cell = (k: string) => (byKind[k] ? `${byKind[k][0]}/${byKind[k][1]}` : '—');
  essRows.push(`|${file}|${cell('heading')}|${cell('term')}|${cell('number')}|${cell('item')}|${cell('def')}|${es.length ? ((found / es.length) * 100).toFixed(1) : '100.0'}%|`);
}

/* ---------------------------------------------------------------------------------------------
 * Lecture notes 4–6 (site-kit/source-notes/lecture4-6-notes.md): summaries in the guide's wording,
 * so they are checked by their «hard» tokens — every English term and every number of each
 * block (one block per slide group, «### …») must appear in its chapter (content or built page,
 * which includes the redrawn diagrams) — and every block must map to at least one section.
 * ------------------------------------------------------------------------------------------- */
const NOTES_ALLOW: Record<string, string> = {
  'Sales of Point': 'خطأ مطبعي في الشريحة 14؛ المحتوى يعتمد Sales Order Processing (SOP) كما في الدليل',
  'Tow-Tier Architecture': 'خطأ مطبعي في الشريحة 27 («كذا» في الملاحظات)؛ المحتوى Two-Tier',
  'Information Flows': 'صيغة الجمع في نص الشريحة 12؛ المحتوى Information Flow',
  'Apps Modules': 'الشريحة 18 تكتب (Apps Modules)، والمحتوى يكتبها «Apps / Modules» كما في الدليل',
  'Reduce quantity in': 'صيغة الشكل في الشريحة 17؛ اعتُمدت «مواد قيد التوريد» (القاعدة 3 في PROMPT-polish.md)',
  "Inventory'": 'جزء من العبارة السابقة في الشكل نفسه',
  'Reduce quantity in Inventory': 'صيغة الشكل في الشريحة 17؛ اعتُمدت «مواد قيد التوريد» (القاعدة 3)',
  '25%': 'مكتوبة في المحتوى ضمن النطاق «25–40%»',
  'Material Vendor Managed Inventories': 'تسميتان متجاورتان في شكل الشريحة 3 (Material و Vendor Managed Inventories)، وكلتاهما في المحتوى والشكل المعاد رسمه',
};
const fold = (s: string) => s.toLowerCase().replace(/\*\*|\{\{|\}\}/g, '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[\s\-–—]+/g, '');
const SLIDE_REFS = /\(ص[\d–\-]+\)|\[الشرائح? [\d–\- و]+\]|(?:الشريحة|الشريحتان|الشريحتين|الشرائح)\s*[\d–\- و]+|الشكل\s*\(\d+/g;
function notesTokens(body: string): string[] {
  const text = body.replace(SLIDE_REFS, ' ');
  const latin = (text.match(/[A-Za-z][A-Za-z0-9&+.\-'/]*(?: [A-Za-z][A-Za-z0-9&+.\-'/]*)*/g) ?? [])
    .flatMap((t) => t.split(/\s+-\s+|\.\s+|\s*\/\s*/))
    .map((t) => t.replace(/[.,;:]+$/, ''))
    .filter((t) => t.length > 1);
  const nums = text.match(/\d+(?:[.,]\d+)*%?/g) ?? [];
  return [...new Set([...latin, ...nums])];
}
const notesRows: string[] = ['|المحاضرة|الكتل|الكتل المربوطة بأقسام|الرموز (مصطلحات وأرقام)|الموجود|النسبة|', '|---|---|---|---|---|---|'];
const notesMissing: string[] = [];
const notesMap: string[] = [];
const notesAllowed: string[] = [];
let notesTotal = 0;
let notesFound = 0;
for (const n of [4, 5, 6]) {
  const docs = loadDocs().filter((d) => d.file.startsWith(String(n)));
  const secs = docs.flatMap((d) => d.sections).filter((s) => s.num);
  const secText = new Map(secs.map((s) => [s.num!, fold(`${inlineText(s.title)} ${JSON.stringify(s.blocks)}`)]));
  const built = pageText(`chapter/${n}/index.html`) ?? '';
  const hay = fold(docs.map((d) => JSON.stringify(d)).join(' ')) + fold(built);
  const blocks = fs.readFileSync(`site-kit/source-notes/lecture${n}-notes.md`, 'utf8').split(/\n(?=### )/).slice(1);
  let mapped = 0;
  let total = 0;
  let found = 0;
  for (const b of blocks) {
    const head = b.split('\n')[0].replace(/^###\s*/, '');
    const tokens = notesTokens(b.split('\n').slice(1).join('\n'));
    for (const t of tokens) {
      total++;
      if (hay.includes(fold(t))) found++;
      else if (NOTES_ALLOW[t]) { found++; notesAllowed.push(`- المحاضرة ${n} (${head.slice(0, 60)}): «${t}» — ${NOTES_ALLOW[t]}`); }
      else notesMissing.push(`- المحاضرة ${n} (${head.slice(0, 60)}): «${t}»`);
    }
    // map the block to the sections that hold most of its tokens; blocks without tokens map by their title words
    const words = fold(head.replace(/^.*?:\s*/, '').replace(/\(.*?\)|—.*$/g, ''));
    const score = (num: string) => tokens.filter((t) => secText.get(num)!.includes(fold(t))).length + (words.length > 4 && secText.get(num)!.includes(words) ? 5 : 0);
    const ranked = secs.map((s) => [s.num!, score(s.num!)] as const).filter(([, v]) => v > 0).sort((a, c) => c[1] - a[1]);
    const best = ranked.length ? ranked.filter(([, v]) => v >= ranked[0][1] / 2).slice(0, 4).map(([num]) => num) : [];
    if (best.length) mapped++;
    notesMap.push(`|${n}|${head.replace(/\|/g, '/')}|${best.length ? best.join('، ') : '**غير مربوطة**'}|`);
    if (!best.length && tokens.length) notesMissing.push(`- المحاضرة ${n}: الكتلة «${head.slice(0, 60)}» لا ترتبط بأي قسم`);
  }
  notesTotal += total;
  notesFound += found;
  notesRows.push(`|${n}|${blocks.length}|${mapped}|${total}|${found}|${total ? ((found / total) * 100).toFixed(1) : '100.0'}%|`);
}
missing.push(...notesMissing);

const total = ((allFound / allTotal) * 100).toFixed(2);
report.push(
  `**النتيجة الإجمالية: ${allFound} / ${allTotal} وحدة = ${total}%**`, '',
  '## الفصول والمراجعة والمقدمة (الأساسيات)', '',
  'كل أساسية سُجلت قبل التكثيف (`scripts/essentials-baseline.json`) يجب أن تظهر في صفحة ملفها: أسماء الأقسام، والمصطلحات الإنجليزية، والأرقام، وعناصر القوائم والجداول، وعناوين التعريفات. الصياغة حرة.', '',
  ...essRows, '',
  `### أساسيات أعيدت صياغتها عمدًا (${renamed.length})`, '', ...renamed, '',
  '## ملفات الاختبار (مطابقة حرفية)', '', ...rows, '',
);
report.push(
  '## تغطية ملاحظات المحاضرات 4–6 (source-notes)', '',
  'كل مصطلح إنجليزي وكل رقم في كل كتلة من الملاحظات يجب أن يظهر في فصله (المحتوى أو الصفحة المبنية بما فيها الرسوم المعاد رسمها)، وكل كتلة تُربط بأقسامها.', '',
  `**النتيجة: ${notesFound} / ${notesTotal} رمزًا = ${notesTotal ? ((notesFound / notesTotal) * 100).toFixed(2) : '100.00'}%**`, '', ...notesRows, '',
  '### صيغ مقبولة (أخطاء مطبعية في الشرائح أو صيغ مختلفة)', '', ...notesAllowed, '',
  '<details><summary>ربط الكتل بالأقسام</summary>', '', '|المحاضرة|الكتلة|الأقسام|', '|---|---|---|', ...notesMap, '', '</details>', '',
);
report.push(missing.length ? `## المفقود (${missing.length})` : '## لا يوجد مفقود', '', ...missing.slice(0, 500));
fs.writeFileSync('coverage-report.md', report.join('\n'), 'utf8');
console.log(`coverage: ${allFound}/${allTotal} = ${total}%  (${missing.length} missing) → coverage-report.md`);
process.exit(missing.length ? 1 : 0);
