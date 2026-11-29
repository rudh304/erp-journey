/** Exam types and labels shared by the server (lib/exam.ts) and the browser island. No Node imports here. */
import type { Inline } from './parser/types';

export interface Ref { section: string; quote: string; file?: string }
export interface Option { letter: string; text: Inline[] }

export type Part = 'mcq' | 'tf' | 'match' | 'scenario' | 'analysis';

export const PART_LABEL: Record<Part, string> = {
  mcq: 'الاختيار من متعدد',
  tf: 'صح أو خطأ',
  match: 'التوصيل',
  scenario: 'أسئلة السيناريو',
  analysis: 'أسئلة الفهم والتحليل',
};

/** A question as sent to the browser: no answers, no explanations. */
export type PublicQuestion =
  | { id: string; part: 'mcq'; n: number; text: Inline[]; options: Option[] }
  | { id: string; part: 'tf'; n: number; text: Inline[] }
  | { id: string; part: 'match'; n: number; group: string; title: Inline[]; headLeft: Inline[]; headRight: Inline[]; headNum: Inline[]; headLetter: Inline[]; left: { n: string; text: Inline[] }[]; right: { letter: string; text: Inline[] }[] }
  | { id: string; part: 'scenario' | 'analysis'; n: number; text: Inline[] };
