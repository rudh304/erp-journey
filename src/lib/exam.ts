/**
 * Practice exam: questions are parsed from site-kit/content/95_exam.md (chapters 1–3) and
 * 96_exam_4_6.md (chapters 4–6); answers come from src/data/exam-answers.json and
 * exam-answers-4-6.json (derived from the content and verified by scripts/verify-exam-key.ts).
 * 97_exam_4_6_key.md is the source of the second key and is never rendered.
 */
import { getDoc } from './content';
import { inlineText, parseInline } from './parser/inline';
import type { Block, Inline } from './parser/types';
import key from '../data/exam-answers.json';
import key46 from '../data/exam-answers-4-6.json';
import type { ExamSet, Option, PublicQuestion, Ref } from './exam-types';

export { PART_LABEL } from './exam-types';
export type { ExamSet, Option, PublicQuestion, Ref } from './exam-types';

type Rubric = { point: string; ref: Ref; w?: number }[];
type Base = { id: string; set: ExamSet; n: number; chapter: number };
export type Question =
  | (Base & { part: 'mcq'; text: Inline[]; options: Option[]; correct: string; why: string; distractors: Record<string, string>; ref: Ref })
  | (Base & { part: 'tf'; text: Inline[]; correct: boolean; why: string; ref: Ref })
  | (Base & { part: 'match'; group: string; title: Inline[]; headLeft: Inline[]; headRight: Inline[]; headNum: Inline[]; headLetter: Inline[];
      left: { n: string; text: Inline[] }[]; right: { letter: string; text: Inline[] }[]; pairs: Record<string, string>; refs: Record<string, Ref> })
  | (Base & { part: 'scenario' | 'analysis'; text: Inline[]; model: string; rubric: Rubric });

const OPTION = /^([أبجد])\)\s*/;

function stripOptionLetter(nodes: Inline[]): Option {
  const [first, ...rest] = nodes;
  if (first?.t !== 'text') throw new Error('option without letter');
  const m = first.v.match(OPTION);
  if (!m) throw new Error(`option without letter: ${first.v}`);
  const head = first.v.slice(m[0].length);
  return { letter: m[1], text: [...(head ? [{ t: 'text' as const, v: head }] : []), ...rest] };
}

const list = (blocks: Block[]) => {
  const ol = blocks.find((b): b is Extract<Block, { k: 'ol' }> => b.k === 'ol');
  if (!ol) throw new Error('exam: expected a numbered list');
  return ol.items;
};

type Key = typeof key;

export function getExam() {
  const first = getExam13();
  return { ...first, questions: [...first.questions, ...getExam46()] };
}

function getExam13() {
  const doc = getDoc('95_exam.md');
  const [mcqSec, tfSec, matchSec, scSec, anSec] = doc.sections;
  const questions: Question[] = [];

  list(mcqSec.blocks).forEach((it, i) => {
    const k = (key.mcq as Key['mcq'])[String(i + 1) as keyof Key['mcq']];
    questions.push({ id: `mcq-${i + 1}`, set: 1, part: 'mcq', n: i + 1, chapter: k.chapter, text: it.text,
      options: it.sub.map(stripOptionLetter), correct: k.correct, why: k.why, distractors: k.distractors as Record<string, string>, ref: k.ref });
  });

  list(tfSec.blocks).forEach((it, i) => {
    const k = (key.tf as Key['tf'])[String(i + 1) as keyof Key['tf']];
    questions.push({ id: `tf-${i + 1}`, set: 1, part: 'tf', n: i + 1, chapter: k.chapter, text: it.text, correct: k.correct, why: k.why, ref: k.ref });
  });

  // matching: "### مجموعة (أ): ..." followed by a 4-column table (رقم | left | حرف | right)
  let group = 0;
  for (let i = 0; i < matchSec.blocks.length; i++) {
    const h = matchSec.blocks[i];
    if (h.k !== 'h') continue;
    const t = matchSec.blocks[i + 1];
    if (t?.k !== 'table') throw new Error('exam: matching heading without table');
    const letter = inlineText(h.text).match(/\(([^)]+)\)/)![1];
    const k = (key.match as Key['match'])[letter as keyof Key['match']];
    group++;
    questions.push({
      id: `match-${letter}`, set: 1, part: 'match', n: group, chapter: k.chapter, group: letter, title: h.text,
      headLeft: t.head[1], headRight: t.head[3], headNum: t.head[0], headLetter: t.head[2],
      left: t.rows.map((r) => ({ n: inlineText(r[0]), text: r[1] })),
      right: t.rows.map((r) => ({ letter: inlineText(r[2]), text: r[3] })),
      pairs: k.pairs as Record<string, string>,
      refs: k.refs as Record<string, Ref>,
    });
  }

  for (const [sec, part] of [[scSec, 'scenario'], [anSec, 'analysis']] as const) {
    list(sec.blocks).forEach((it, i) => {
      const k = (key[part] as Record<string, { chapter: number; model: string; rubric: Rubric }>)[String(i + 1)];
      questions.push({ id: `${part}-${i + 1}`, set: 1, part, n: i + 1, chapter: k.chapter, text: it.text, model: k.model, rubric: k.rubric });
    });
  }

  return {
    intro: doc.lead,               // «طريقة استخدام الاختبار»
    title: doc.title!,
    sectionTitles: doc.sections.map((s) => s.title),
    closing: doc.sections[5]?.blocks.filter((b) => b.k === 'box') ?? [], // «بعد أن تنتهي»
    questions,
  };
}

/** Chapters 4–6: every question line carries its id («c4-6-mcq-1. …»); a matching question is followed by two lines «(1) … (2) …» and «(أ) … (ب) …». */
const ID_46 = /^c4-6-(mcq|tf|match|scenario|analysis)-(\d+)$/;
const MATCH_HEADS = { num: 'رقم', left: 'العنصر', letter: 'الحرف', right: 'الوصف' };

/** «(1) أ (2) ب» → [{ mark: '1', text: 'أ' }, …] */
export function splitMarked(line: string, marker: RegExp): { mark: string; text: string }[] {
  const parts = line.split(marker);
  const out: { mark: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) out.push({ mark: parts[i], text: parts[i + 1].trim() });
  return out;
}

function getExam46(): Question[] {
  const doc = getDoc('96_exam_4_6.md');
  const k46 = key46 as unknown as Record<string, Record<string, Record<string, never>>>;
  const out: Question[] = [];
  for (const sec of doc.sections) {
    sec.blocks.forEach((b, bi) => {
      if (b.k !== 'ol') return;
      for (const it of b.items) {
        const m = it.id?.match(ID_46);
        if (!m) throw new Error(`96_exam_4_6.md: question without an id: ${inlineText(it.text).slice(0, 40)}`);
        const part = m[1] as Question['part'];
        const n = Number(m[2]);
        const k = k46[part]?.[it.id!];
        if (!k) throw new Error(`exam-answers-4-6.json: no key for ${it.id}`);
        const base = { id: it.id!, set: 2 as const, n, chapter: k.chapter as number };
        switch (part) {
          case 'mcq': out.push({ ...base, part, text: it.text, options: it.sub.map(stripOptionLetter), correct: k.correct, why: k.why, distractors: k.distractors, ref: k.ref }); break;
          case 'tf': out.push({ ...base, part, text: it.text, correct: k.correct, why: k.why, ref: k.ref }); break;
          case 'match': {
            const ul = sec.blocks[bi + 1];
            if (ul?.k !== 'ul' || ul.items.length !== 2) throw new Error(`96_exam_4_6.md: ${it.id} needs two lines «(1) …» and «(أ) …»`);
            const left = splitMarked(inlineText(ul.items[0].text), /\((\d+)\)\s*/).map((x) => ({ n: x.mark, text: parseInline(x.text) }));
            const right = splitMarked(inlineText(ul.items[1].text), /\(([ء-ي])\)\s*/).map((x) => ({ letter: x.mark, text: parseInline(x.text) }));
            out.push({ ...base, part, group: String(n), title: it.text, headNum: parseInline(MATCH_HEADS.num), headLeft: parseInline(MATCH_HEADS.left),
              headLetter: parseInline(MATCH_HEADS.letter), headRight: parseInline(MATCH_HEADS.right), left, right, pairs: k.pairs, refs: k.refs });
            break;
          }
          default: out.push({ ...base, part, text: it.text, model: k.model, rubric: k.rubric });
        }
      }
    });
  }
  return out;
}

export function toPublic(q: Question): PublicQuestion {
  const b = { id: q.id, set: q.set, n: q.n };
  switch (q.part) {
    case 'mcq': return { ...b, part: q.part, text: q.text, options: q.options };
    case 'tf': return { ...b, part: q.part, text: q.text };
    case 'match': return { ...b, part: q.part, group: q.group, title: q.title, headLeft: q.headLeft, headRight: q.headRight, headNum: q.headNum, headLetter: q.headLetter, left: q.left, right: q.right };
    default: return { ...b, part: q.part, text: q.text };
  }
}

/** Weight of one rubric point (chapters 4–6 rubrics are weighted, e.g. 1.5 and 0.5; chapters 1–3 count one each). */
export const pointWeight = (r: { w?: number }) => r.w ?? 1;

/** Maximum score per question (rubric points by weight; a matching group one per pair). */
export function maxScore(q: Question): number {
  if (q.part === 'match') return q.left.length;
  if (q.part === 'scenario' || q.part === 'analysis') return q.rubric.reduce((a, r) => a + pointWeight(r), 0);
  return 1;
}

/** The five part headings of an exam file, verbatim («القسم الأول: الاختيار من متعدد (Multiple Choice)» …). */
export function getPartTitles(set: ExamSet = 1): Record<PublicQuestion['part'], string> {
  const [mcq, tf, match, scenario, analysis] = getDoc(set === 1 ? '95_exam.md' : '96_exam_4_6.md').sections.map((s) => inlineText(s.title));
  return { mcq, tf, match, scenario, analysis };
}

/** Title of each exam file («الاختبار التدريبي الشامل», «الاختبار التدريبي: الفصول 4–6»). */
export const getExamTitles = (): Record<ExamSet, string> => ({ 1: getDoc('95_exam.md').titleRaw!, 2: getDoc('96_exam_4_6.md').titleRaw! });
