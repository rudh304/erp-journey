/**
 * Client-side answer key. Imported dynamically by the exam island so the answers are never
 * part of the page HTML (they are only fetched as a separate script chunk once the exam starts).
 */
import key from '../data/exam-answers.json';
import key46 from '../data/exam-answers-4-6.json';
import type { Ref } from './exam-types';

export type Key =
  | { part: 'mcq'; correct: string; why: string; distractors: Record<string, string>; ref: Ref }
  | { part: 'tf'; correct: boolean; why: string; ref: Ref }
  | { part: 'match'; pairs: Record<string, string>; refs: Record<string, Ref> }
  | { part: 'scenario' | 'analysis'; model: string; rubric: { point: string; ref: Ref; w?: number }[] };

/** Chapters 4–6 questions carry their own id: c4-6-<part>-<n>. */
const ID_46 = /^c4-6-(mcq|tf|match|scenario|analysis)-\d+$/;

export function keyFor(id: string): Key {
  const m = id.match(ID_46);
  if (m) {
    const part = m[1] as Key['part'];
    const k = (key46 as unknown as Record<string, Record<string, Omit<Key, 'part'>>>)[part][id];
    if (!k) throw new Error(`no key for ${id}`);
    return { part, ...k } as Key;
  }
  const [part, n] = id.split(/-(.+)/) as [Key['part'], string];
  const k = (key as unknown as Record<string, Record<string, Omit<Key, 'part'>>>)[part][n];
  if (!k) throw new Error(`no key for ${id}`);
  return { part, ...k } as Key;
}
