/**
 * Coverage check: every heading, paragraph, list item, table cell, box title, English term
 * and number from site-kit/content must appear in the built site (dist/).
 *
 * Each content file is checked against the page(s) that are meant to show it, so a chapter
 * paragraph only counts if it is on that chapter's page. Comparison ignores whitespace and
 * markup (`**`, `{{ }}`), nothing else.
 *
 * Usage: tsx scripts/coverage-check.ts   (after `astro build`)
 * Writes coverage-report.md and exits non-zero if anything is missing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadDocs } from '../src/lib/content';
import { inlineText } from '../src/lib/parser/inline';
import type { Block, Doc, Inline } from '../src/lib/parser/types';

const DIST = path.resolve('dist');

/** Which built pages must contain each content file. */
const PAGES: Record<string, string[]> = {
  '00_intro.md': ['intro/index.html'],
  // the review page links to the glossary and comparisons for tables ب and ج instead of repeating them
  '90_review.md': ['review/index.html', 'glossary/index.html', 'compare/index.html'],
  '95_exam.md': ['exam/index.html', 'exam/about/index.html'],
};
const pagesFor = (file: string) => PAGES[file] ?? [`chapter/${file[0]}/index.html`];

/**
 * Content intentionally not rendered (agreed in PLAN.md §0 item 3): the empty answer-sheet grid
 * (the table in «ورقة الإجابة» at the end of 95_exam.md), replaced by the interactive exam.
 */
const EXCLUDED = (file: string, sectionTitle: string, b: Block) =>
  file === '95_exam.md' && sectionTitle === 'ورقة الإجابة' && b.k === 'table';

const norm = (s: string) => s.replace(/\s+/g, '');

function decode(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function pageText(rel: string): string | null {
  const f = path.join(DIST, rel);
  if (!fs.existsSync(f)) return null;
  const html = fs.readFileSync(f, 'utf8')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, '');
  return norm(decode(html));
}

type Unit = { kind: 'heading' | 'text' | 'cell' | 'term' | 'number'; text: string; where: string };

function termsOf(nodes: Inline[]): string[] {
  return nodes.flatMap((n) => (n.t === 'term' ? [n.v] : n.t === 'bold' ? termsOf(n.c) : []));
}

function units(doc: Doc): Unit[] {
  const out: Unit[] = [];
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
          b.rows.flat().forEach((c) => add('cell', c, where));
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
  walk(doc.lead, 'lead');
  for (const s of doc.sections) {
    const where = s.num ?? s.titleRaw;
    add('heading', s.title, where);
    walk(s.blocks.filter((b) => !EXCLUDED(doc.file, s.titleRaw, b)), where);
  }
  return out;
}

const report: string[] = ['# تقرير التغطية', '', `تاريخ: ${new Date().toISOString()}`, ''];
const rows: string[] = ['|الملف|الصفحة|العناوين|الفقرات والنقاط|خلايا الجداول|المصطلحات|الأرقام|النسبة|', '|---|---|---|---|---|---|---|---|'];
const missing: string[] = [];
let allTotal = 0;
let allFound = 0;

for (const doc of loadDocs()) {
  const pages = pagesFor(doc.file);
  const texts = pages.map(pageText);
  const available = texts.filter((t): t is string => t !== null);
  const hay = available.join('\n');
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

const total = ((allFound / allTotal) * 100).toFixed(2);
report.push(`**النتيجة الإجمالية: ${allFound} / ${allTotal} وحدة = ${total}%**`, '', ...rows, '');
report.push('المستثنى بالاتفاق (PLAN.md §0 بند 3): جدول «ورقة الإجابة» الفارغ (خانات بلا محتوى) في `95_exam.md` فقط؛ عنوانه ومربع «بعد أن تنتهي» معروضان.', '');
report.push(missing.length ? `## المفقود (${missing.length})` : '## لا يوجد مفقود', '', ...missing.slice(0, 500));
fs.writeFileSync('coverage-report.md', report.join('\n'), 'utf8');
console.log(`coverage: ${allFound}/${allTotal} = ${total}%  (${missing.length} missing) → coverage-report.md`);
process.exit(missing.length ? 1 : 0);
