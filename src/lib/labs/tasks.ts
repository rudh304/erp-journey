/**
 * The shared lab framework (chapters 4–6): «توقّع ← نفّذ ← تحقّق ← افهم الخطأ».
 * A lab is a list of tasks; each task is checked item by item, and every wrong answer gets a
 * specific diagnosis with the section that explains it. Pure data and functions (no UI), so
 * Vitest can check each generator and each diagnosis rule. The UI is components/islands/labs/kit.
 */

/** A diagnosis: what went wrong, why, and where the course explains it. */
export interface Diagnosis { msg: string; section: string }

/** Three hint levels: the concept, the method, the first step solved. Each hint used costs one point. */
export type Hints = [string, string, string];

export interface ClassifyItem {
  id: string;
  text: string;
  bin: string;
  /** shown after checking, right or wrong: why this item belongs to its bin */
  why: string;
  section: string;
  /** a specific diagnosis when the learner picks a given wrong bin */
  wrong?: Record<string, string>;
}
export interface ClassifyTask {
  kind: 'classify'; id: string; title: string; prompt: string;
  bins: { id: string; label: string }[];
  items: ClassifyItem[];
  hints: Hints;
}

export interface OrderTask {
  kind: 'order'; id: string; title: string; prompt: string;
  /** in the correct order */
  steps: { id: string; text: string }[];
  section: string;
  hints: Hints;
}

export interface NumberField {
  id: string;
  label: string;
  answer: number;
  suffix?: string;
  /** absolute tolerance (default 0.01) */
  tol?: number;
  section: string;
  /** recognise a typical mistake from the value itself */
  diagnose?: (v: number) => string | null;
}
export interface NumberTask {
  kind: 'numbers'; id: string; title: string; prompt: string;
  /** facts of the case, shown above the fields */
  facts: string[];
  fields: NumberField[];
  hints: Hints;
}

export interface ChoiceTask {
  kind: 'choice'; id: string; title: string; prompt: string;
  options: { id: string; text: string; correct: boolean; why: string }[];
  section: string;
  /** more than one correct option */
  multi?: boolean;
  hints: Hints;
}

export interface ChecklistTask {
  kind: 'checklist'; id: string; title: string; prompt: string;
  /** the learner writes first, then ticks what the answer covers (self-assessment) */
  points: string[];
  model: string;
  section: string;
  hints: Hints;
}

export type Task = ClassifyTask | OrderTask | NumberTask | ChoiceTask | ChecklistTask;

/** A lab case: its tasks, whether it is generated (shown with «حالة تدريبية»), and its story line. */
export interface LabCase { seed: number; generated: boolean; intro: string; tasks: Task[] }

/* ---------- checking ---------- */
export interface ItemResult { id: string; ok: boolean; diagnosis?: Diagnosis }

export function checkClassify(t: ClassifyTask, answers: Record<string, string | undefined>): ItemResult[] {
  return t.items.map((it) => {
    const a = answers[it.id];
    if (a === it.bin) return { id: it.id, ok: true };
    const label = t.bins.find((b) => b.id === it.bin)!.label;
    const msg = (a && it.wrong?.[a]) ?? `${a ? 'ليس في هذا التصنيف' : 'لم تصنّفه'}: مكانه «${label}». ${it.why}`;
    return { id: it.id, ok: false, diagnosis: { msg, section: it.section } };
  });
}

/** Order: each position is right or wrong; a wrong one names the step that belongs there. */
export function checkOrder(t: OrderTask, order: string[]): ItemResult[] {
  return t.steps.map((s, i) => {
    const at = order[i];
    if (at === s.id) return { id: at, ok: true };
    const placed = t.steps.findIndex((x) => x.id === at);
    const msg = placed === -1
      ? `الموضع ${i + 1} فارغ؛ مكانه «${s.text}».`
      : `«${t.steps[placed].text}» مكانها الخطوة ${placed + 1}، لا ${i + 1}. الخطوة ${i + 1} هي «${s.text}».`;
    return { id: at ?? `empty-${i}`, ok: false, diagnosis: { msg, section: t.section } };
  });
}

export function checkNumbers(t: NumberTask, values: Record<string, number | undefined>): ItemResult[] {
  return t.fields.map((f) => {
    const v = values[f.id];
    if (v !== undefined && Number.isFinite(v) && Math.abs(v - f.answer) <= (f.tol ?? 0.01)) return { id: f.id, ok: true };
    const specific = v !== undefined && Number.isFinite(v) ? f.diagnose?.(v) : null;
    const msg = specific ?? (v === undefined || !Number.isFinite(v) ? 'لم تُدخل قيمة.' : `القيمة الصحيحة ${fmtNum(f.answer)}${f.suffix ? ` ${f.suffix}` : ''}.`);
    return { id: f.id, ok: false, diagnosis: { msg, section: f.section } };
  });
}

export function checkChoice(t: ChoiceTask, picked: string[]): ItemResult[] {
  if (t.multi) {
    return t.options.map((o) => {
      const ok = picked.includes(o.id) === o.correct;
      return ok ? { id: o.id, ok } : { id: o.id, ok, diagnosis: { msg: o.why, section: t.section } };
    });
  }
  const o = t.options.find((x) => x.id === picked[0]);
  if (o?.correct) return [{ id: o.id, ok: true }];
  return [{ id: o?.id ?? 'none', ok: false, diagnosis: { msg: o ? o.why : 'لم تختر إجابة.', section: t.section } }];
}

/** Points available in a task (one per item / position / field; a choice counts one). */
export function taskMax(t: Task): number {
  switch (t.kind) {
    case 'classify': return t.items.length;
    case 'order': return t.steps.length;
    case 'numbers': return t.fields.length;
    case 'choice': return t.multi ? t.options.length : 1;
    case 'checklist': return t.points.length;
  }
}

/** Score of a checked task, minus one point per hint used (never below zero). */
export const taskScore = (results: ItemResult[], hintsUsed: number) => Math.max(0, results.filter((r) => r.ok).length - hintsUsed);

/* ---------- helpers for generators ---------- */
/** Small seeded random generator (mulberry32), so a «حالة جديدة» can be reproduced in tests. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = <T>(r: () => number, a: readonly T[]): T => a[Math.floor(r() * a.length)];
export const between = (r: () => number, lo: number, hi: number, step = 1) => lo + step * Math.floor(r() * ((hi - lo) / step + 1));
export function shuffled<T>(r: () => number, a: readonly T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
/** Western digits with thousands separators, as the course writes them (4,645). */
export const fmtNum = (n: number) => (Math.round(n * 100) / 100).toLocaleString('en-US');
