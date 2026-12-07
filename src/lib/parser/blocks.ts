import { parseInline } from './inline';
import { BOX_TYPES, type Block, type BoxType, type Doc, type ListItem, type Section, type StoryLine } from './types';

export class ParseError extends Error {
  constructor(file: string, line: number, msg: string) {
    super(`${file}:${line}: ${msg}`);
  }
}

/** Names that can speak in a story box, longest first so "م. ريم" wins over shorter matches. */
export const SPEAKERS = [
  'م. ريم', 'سارة', 'منى', 'سامي', 'فهد', 'نورة', 'طارق', 'ليلى', 'عبير', 'يوسف',
];

const BOX_OPEN = /^\[([a-z]+)(?::\s*(.*))?\]$/;
const IMG = /^IMG:\s*(\S+)\s*\|\s*([\d.]+)\s*$/;
const SECTION_NUM = /^(\d+\.\d+)\s+(.*)$/;
/** Where a think box's hidden answer starts; chapters 5–6 also give a suggested model answer for practice. */
const ANSWER = /^\*\*(?:الجواب|نموذج مقترح \(للتدريب\)|إجابة مقترحة \(للتدريب\)):\*\*/;
/** A numbered question that carries its own id: «c4-6-mcq-1. نص السؤال» (96_exam_4_6.md). */
const ITEM_ID = /^(c\d+-\d+-[a-z]+-\d+)\.\s+(.*)$/;

function cells(line: string): string[] {
  return line.trim().slice(1, -1).split('|').map((c) => c.trim());
}

/** Detect «quoted speech» attributed to a known character within one line. */
export function storyLine(raw: string): StoryLine | undefined {
  // speech is a «quote» introduced by a colon ("تقول م. ريم: «…»"); other «…» are titles
  const m = raw.match(/:\s*«/);
  if (!m) return undefined;
  const open = m.index! + m[0].length - 1;
  let close = raw.indexOf('»', open + 1);
  if (close === -1) return undefined;
  // keep trailing punctuation with the quote instead of an orphan line
  while (/[.،؛!؟]/.test(raw[close + 1] ?? '')) close++;
  const before = raw.slice(0, open);
  let speaker: string | undefined;
  let at = -1;
  for (const name of SPEAKERS) {
    const idx = before.lastIndexOf(name);
    // "لـ منى" / "إلى منى" names the listener, not the speaker
    const addressee = /(?:لـ|إلى)\s*$/.test(before.slice(0, idx));
    if (idx > at && !addressee) {
      at = idx;
      speaker = name;
    }
  }
  if (!speaker) return undefined;
  return {
    speaker,
    narration: parseInline(before.trimEnd()),
    quote: parseInline(raw.slice(open, close + 1)),
    after: parseInline(raw.slice(close + 1).trim()),
  };
}

interface Ctx {
  file: string;
  stem: string;
  boxCount: number;
  headCount: number;
}

/** Parse a run of lines (top level or box body) into blocks. */
function parseLines(lines: { n: number; s: string }[], ctx: Ctx, inStory: boolean, sectionId: () => string): Block[] {
  const blocks: Block[] = [];
  let weights: number[] | undefined;
  let i = 0;

  while (i < lines.length) {
    const { n, s: rawLine } = lines[i];
    const line = rawLine.trimEnd();

    if (line.trim() === '' || line.trim() === '---') { i++; continue; }

    // ---- box ----
    const bm = line.match(BOX_OPEN);
    if (bm && line !== '[/]') {
      const type = bm[1] as BoxType;
      if (!BOX_TYPES.includes(type)) throw new ParseError(ctx.file, n, `unknown box type "${bm[1]}"`);
      const body: { n: number; s: string }[] = [];
      i++;
      while (i < lines.length && lines[i].s.trim() !== '[/]') {
        if (BOX_OPEN.test(lines[i].s.trim()) && lines[i].s.trim() !== '[/]')
          throw new ParseError(ctx.file, lines[i].n, 'nested box is not supported');
        body.push(lines[i]);
        i++;
      }
      if (i >= lines.length) throw new ParseError(ctx.file, n, `box "${type}" is not closed`);
      i++; // skip [/]
      const id = `${ctx.stem}-b${++ctx.boxCount}`;
      let answer: Block[] | undefined;
      let qLines = body;
      if (type === 'think') {
        const ai = body.findIndex((l) => ANSWER.test(l.s.trim()));
        if (ai !== -1) {
          qLines = body.slice(0, ai);
          answer = parseLines(body.slice(ai), ctx, false, sectionId);
        }
      }
      blocks.push({
        k: 'box', id, type,
        title: bm[2] ? parseInline(bm[2]) : undefined,
        body: parseLines(qLines, ctx, type === 'story', sectionId),
        answer,
      });
      continue;
    }
    if (line.trim() === '[/]') throw new ParseError(ctx.file, n, 'stray [/]');

    // ---- headings (### only; # and ## are handled by the document splitter) ----
    if (line.startsWith('### ')) {
      const raw = line.slice(4).trim();
      blocks.push({ k: 'h', level: 3, id: `${sectionId()}-h${++ctx.headCount}`, text: parseInline(raw), raw });
      i++;
      continue;
    }
    if (/^#{1,2} /.test(line)) throw new ParseError(ctx.file, n, 'heading inside a box');

    // ---- image ----
    if (line.startsWith('IMG:')) {
      const m = line.match(IMG);
      if (!m) throw new ParseError(ctx.file, n, 'malformed IMG line');
      const name = m[1].split('/').pop()!.replace(/\.png$/, '');
      blocks.push({ k: 'img', src: m[1], name, width: Number(m[2]) });
      i++;
      continue;
    }

    // ---- table ----
    if (line.startsWith('|w=')) {
      weights = line.slice(3, -1).split(',').map(Number);
      i++;
      continue;
    }
    if (line.startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].s.trim().startsWith('|') && !lines[i].s.trim().startsWith('|w=')) {
        rows.push(cells(lines[i].s));
        i++;
      }
      const [head, ...body] = rows;
      blocks.push({
        k: 'table', weights,
        head: head.map(parseInline),
        rows: body.map((r) => r.map(parseInline)),
      });
      weights = undefined;
      continue;
    }

    // ---- lists ----
    const isUl = (s: string) => s.startsWith('- ');
    const olm = (s: string) => s.match(/^(\d+)\.\s+(.*)$/) ?? s.match(ITEM_ID);
    if (isUl(line) || olm(line)) {
      const ordered = !isUl(line);
      const items: ListItem[] = [];
      const start = ordered ? Number(olm(line)![1].match(/\d+$/)![0]) : 1;
      while (i < lines.length) {
        const l = lines[i].s.trimEnd();
        if (l.startsWith('-- ')) {
          if (!items.length) throw new ParseError(ctx.file, lines[i].n, 'sub-item without parent');
          items[items.length - 1].sub.push(parseInline(l.slice(3)));
        } else if (!ordered && isUl(l)) {
          items.push({ text: parseInline(l.slice(2)), sub: [] });
        } else if (ordered && olm(l)) {
          const m = olm(l)!;
          items.push({ text: parseInline(m[2]), sub: [], ...(ITEM_ID.test(l) ? { id: m[1] } : {}) });
        } else break;
        i++;
      }
      blocks.push(ordered ? { k: 'ol', items, start } : { k: 'ul', items });
      continue;
    }
    if (line.startsWith('-- ')) throw new ParseError(ctx.file, n, 'sub-item without parent');

    // ---- paragraph (one line = one paragraph) ----
    const raw = line.trim();
    const p: Block = { k: 'p', text: parseInline(raw), raw };
    if (inStory) {
      const sl = storyLine(raw);
      if (sl) p.story = sl;
    }
    blocks.push(p);
    i++;
  }
  return blocks;
}

/** Parse one content file into a document: optional `#` title, lead blocks, and `##` sections. */
export function parseDoc(file: string, src: string): Doc {
  const stem = file.replace(/\.md$/, '');
  const ctx: Ctx = { file, stem, boxCount: 0, headCount: 0 };
  const lines = src.replace(/\r\n?/g, '\n').split('\n').map((s, idx) => ({ n: idx + 1, s }));

  const doc: Doc = { file, lead: [], sections: [] };
  // split on # / ## (only at top level — never inside a box)
  let chunk: { n: number; s: string }[] = [];
  let current: Omit<Section, 'blocks'> | null = null;
  let inBox = false;
  let unnumbered = 0;

  const sectionId = () => current?.id ?? `${stem}-lead`;
  const close = () => {
    const blocks = parseLines(chunk, ctx, false, sectionId);
    if (current) doc.sections.push({ ...current, blocks });
    else doc.lead.push(...blocks);
    chunk = [];
  };

  for (const l of lines) {
    const t = l.s.trim();
    if (!inBox && BOX_OPEN.test(t) && t !== '[/]') inBox = true;
    else if (inBox && t === '[/]') inBox = false;

    if (!inBox && t.startsWith('# ')) {
      if (doc.title) throw new ParseError(file, l.n, 'second # title in file');
      close();
      doc.titleRaw = t.slice(2);
      doc.title = parseInline(doc.titleRaw);
      continue;
    }
    if (!inBox && t.startsWith('## ')) {
      close();
      const raw = t.slice(3);
      const m = raw.match(SECTION_NUM);
      ctx.headCount = 0;
      current = m
        ? { num: m[1], id: `s-${m[1].replace('.', '-')}`, title: parseInline(m[2]), titleRaw: m[2], file }
        : { id: `${stem}-s${++unnumbered}`, title: parseInline(raw), titleRaw: raw, file };
      continue;
    }
    chunk.push(l);
  }
  close();
  return doc;
}
