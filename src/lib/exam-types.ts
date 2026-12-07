/** Exam types and labels shared by the server (lib/exam.ts) and the browser island. No Node imports here. */
import type { Inline } from './parser/types';

/** `note`: where in the section, e.g. «الخطوة 4» (from 97_exam_4_6_key.md). */
export interface Ref { section: string; quote: string; file?: string; note?: string }
export interface Option { letter: string; text: Inline[] }

export type Part = 'mcq' | 'tf' | 'match' | 'scenario' | 'analysis';

export const PART_LABEL: Record<Part, string> = {
  mcq: 'الاختيار من متعدد',
  tf: 'صح أو خطأ',
  match: 'التوصيل',
  scenario: 'أسئلة السيناريو',
  analysis: 'أسئلة الفهم والتحليل',
};

/** Which exam a question belongs to: 1 = chapters 1–3 (95_exam.md), 2 = chapters 4–6 (96_exam_4_6.md). */
export type ExamSet = 1 | 2;
export const SET_LABEL: Record<ExamSet | 0, string> = { 1: 'الفصول 1–3', 2: 'الفصول 4–6', 0: 'الشامل' };

/** A question as sent to the browser: no answers, no explanations. */
export type PublicQuestion =
  | { id: string; set: ExamSet; part: 'mcq'; n: number; text: Inline[]; options: Option[] }
  | { id: string; set: ExamSet; part: 'tf'; n: number; text: Inline[] }
  | { id: string; set: ExamSet; part: 'match'; n: number; group: string; title: Inline[]; headLeft: Inline[]; headRight: Inline[]; headNum: Inline[]; headLetter: Inline[]; left: { n: string; text: Inline[] }[]; right: { letter: string; text: Inline[] }[] }
  | { id: string; set: ExamSet; part: 'scenario' | 'analysis'; n: number; text: Inline[] };
