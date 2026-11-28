/**
 * Client-side answer key. Imported dynamically by the exam island so the answers are never
 * part of the page HTML (they are only fetched as a separate script chunk once the exam starts).
 */
import key from '../data/exam-answers.json';
import type { Ref } from './exam-types';

export type Key =
  | { part: 'mcq'; correct: string; why: string; distractors: Record<string, string>; ref: Ref }
  | { part: 'tf'; correct: boolean; why: string; ref: Ref }
  | { part: 'match'; pairs: Record<string, string>; refs: Record<string, Ref> }
  | { part: 'scenario' | 'analysis'; model: string; rubric: { point: string; ref: Ref }[] };

export function keyFor(id: string): Key {
  const [part, n] = id.split(/-(.+)/) as [Key['part'], string];
  const k = (key as unknown as Record<string, Record<string, Omit<Key, 'part'>>>)[part][n];
  if (!k) throw new Error(`no key for ${id}`);
  return { part, ...k } as Key;
}
