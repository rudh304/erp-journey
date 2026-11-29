/**
 * Practice exam: questions are parsed from site-kit/content/95_exam.md (the content source),
 * answers come from src/data/exam-answers.json (derived from the content and verified by
 * scripts/verify-exam-key.ts).
 */
import { getDoc } from './content';
import { inlineText } from './parser/inline';
import type { Block, Inline } from './parser/types';
import key from '../data/exam-answers.json';
import type { Option, PublicQuestion, Ref } from './exam-types';

export { PART_LABEL } from './exam-types';
export type { Option, PublicQuestion, Ref } from './exam-types';

export type Question =
  | { id: string; part: 'mcq'; n: number; chapter: number; text: Inline[]; options: Option[]; correct: string; why: string; distractors: Record<string, string>; ref: Ref }
  | { id: string; part: 'tf'; n: number; chapter: number; text: Inline[]; correct: boolean; why: string; ref: Ref }
  | { id: string; part: 'match'; n: number; chapter: number; group: string; title: Inline[]; headLeft: Inline[]; headRight: Inline[]; headNum: Inline[]; headLetter: Inline[];
      left: { n: string; text: Inline[] }[]; right: { letter: string; text: Inline[] }[]; pairs: Record<string, string>; refs: Record<string, Ref> }
  | { id: string; part: 'scenario' | 'analysis'; n: number; chapter: number; text: Inline[]; model: string; rubric: { point: string; ref: Ref }[] };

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
  const doc = getDoc('95_exam.md');
  const [mcqSec, tfSec, matchSec, scSec, anSec] = doc.sections;
  const questions: Question[] = [];

  list(mcqSec.blocks).forEach((it, i) => {
    const k = (key.mcq as Key['mcq'])[String(i + 1) as keyof Key['mcq']];
    questions.push({ id: `mcq-${i + 1}`, part: 'mcq', n: i + 1, chapter: k.chapter, text: it.text,
      options: it.sub.map(stripOptionLetter), correct: k.correct, why: k.why, distractors: k.distractors as Record<string, string>, ref: k.ref });
  });

  list(tfSec.blocks).forEach((it, i) => {
    const k = (key.tf as Key['tf'])[String(i + 1) as keyof Key['tf']];
    questions.push({ id: `tf-${i + 1}`, part: 'tf', n: i + 1, chapter: k.chapter, text: it.text, correct: k.correct, why: k.why, ref: k.ref });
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
      id: `match-${letter}`, part: 'match', n: group, chapter: k.chapter, group: letter, title: h.text,
      headLeft: t.head[1], headRight: t.head[3], headNum: t.head[0], headLetter: t.head[2],
      left: t.rows.map((r) => ({ n: inlineText(r[0]), text: r[1] })),
      right: t.rows.map((r) => ({ letter: inlineText(r[2]), text: r[3] })),
      pairs: k.pairs as Record<string, string>,
      refs: k.refs as Record<string, Ref>,
    });
  }

  for (const [sec, part] of [[scSec, 'scenario'], [anSec, 'analysis']] as const) {
    list(sec.blocks).forEach((it, i) => {
      const k = (key[part] as Record<string, { chapter: number; model: string; rubric: { point: string; ref: Ref }[] }>)[String(i + 1)];
      questions.push({ id: `${part}-${i + 1}`, part, n: i + 1, chapter: k.chapter, text: it.text, model: k.model, rubric: k.rubric });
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

export function toPublic(q: Question): PublicQuestion {
  switch (q.part) {
    case 'mcq': return { id: q.id, part: q.part, n: q.n, text: q.text, options: q.options };
    case 'tf': return { id: q.id, part: q.part, n: q.n, text: q.text };
    case 'match': return { id: q.id, part: q.part, n: q.n, group: q.group, title: q.title, headLeft: q.headLeft, headRight: q.headRight, headNum: q.headNum, headLetter: q.headLetter, left: q.left, right: q.right };
    default: return { id: q.id, part: q.part, n: q.n, text: q.text };
  }
}

/** Maximum score per question (rubric points count one each; a matching group one per pair). */
export function maxScore(q: Question): number {
  if (q.part === 'match') return q.left.length;
  if (q.part === 'scenario' || q.part === 'analysis') return q.rubric.length;
  return 1;
}

/** The five part headings of 95_exam.md, verbatim («القسم الأول: الاختيار من متعدد (Multiple Choice)» …). */
export function getPartTitles(): Record<PublicQuestion['part'], string> {
  const [mcq, tf, match, scenario, analysis] = getDoc('95_exam.md').sections.map((s) => inlineText(s.title));
  return { mcq, tf, match, scenario, analysis };
}
