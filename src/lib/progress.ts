/** Learner progress in localStorage. Every access is guarded: storage may be unavailable. */
export const STORAGE_KEY = 'erp-course-progress-v1';

export interface ExamAttempt {
  at: number;
  mode: 'practice' | 'simulation';
  score: number;
  max: number;
  byPart: Record<string, [number, number]>;
  byChapter: Record<string, [number, number]>;
  topics?: [string, number][];               // sections to review, with the number of missed points
}

export interface SelfTestAttempt {
  at: number;
  mode: 'self' | 'simulation';
  known: number;
  total: number;
}

export interface Progress {
  v: 1;
  sections: Record<string, number>;          // "1.15" → finished at
  guesses: Record<string, string>;           // think box id → learner's prediction
  decisions: Record<string, string>;         // decision id → chosen option id
  cards: Record<string, 'known' | 'review'>; // glossary term → status
  exams: ExamAttempt[];
  selftests: SelfTestAttempt[];
  selfMissed: Record<string, number>;        // self-test question id → last time it was not known
  labs?: Record<string, { best: number; max: number; attempts: number }>; // lab slug → best score of a full run
  mistakes?: Record<string, number>;         // section number → mistakes made in the labs (feeds «موضوعات تحتاج مراجعة»)
  last?: { href: string; title: string; at: number };
}

export const empty = (): Progress => ({ v: 1, sections: {}, guesses: {}, decisions: {}, cards: {}, exams: [], selftests: [], selfMissed: {} });

export function load(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty();
    const p = JSON.parse(raw);
    return p?.v === 1 ? { ...empty(), ...p } : empty();
  } catch {
    return empty();
  }
}

export function save(p: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable — progress lives only in this page */
  }
  window.dispatchEvent(new CustomEvent('progress-change'));
}

export function update(fn: (p: Progress) => void): Progress {
  const p = load();
  fn(p);
  save(p);
  return p;
}

export function reset(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('progress-change'));
}

/** Validate an imported JSON file before replacing progress. */
export function importJson(text: string): boolean {
  try {
    const p = JSON.parse(text);
    if (p?.v !== 1 || typeof p.sections !== 'object') return false;
    save({ ...empty(), ...p });
    return true;
  } catch {
    return false;
  }
}
