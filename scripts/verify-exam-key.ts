/**
 * Verify src/data/exam-answers.json against the content:
 *  - every question in 95_exam.md has a key entry (and nothing extra),
 *  - MCQ answers are real option letters and every wrong option has an explanation,
 *  - matching pairs cover every row exactly once,
 *  - every `ref.quote` appears verbatim (ignoring markup and whitespace) in its section
 *    (or in `ref.file` when given), and every referenced section exists.
 * Usage: tsx scripts/verify-exam-key.ts   → exits non-zero on any problem.
 */
import { allSections, getDoc } from '../src/lib/content';
import { getExam, type Ref } from '../src/lib/exam';
import { blocksText } from '../src/lib/stats';
import { inlineText } from '../src/lib/parser/inline';
import { keyFor } from '../src/lib/exam-key';
import { keyFileName } from '../src/lib/key-file';
import { DISPLAY_LETTERS, originalLetter, shownLetter, shuffle } from '../src/lib/exam-shuffle';
import key46 from '../src/data/exam-answers-4-6.json';
import fs from 'node:fs';
import path from 'node:path';

const norm = (s: string) => s.replace(/\*\*|\{\{|\}\}/g, '').replace(/\s+/g, '');
const sections = new Map(allSections().map((s) => [s.num!, norm(`${inlineText(s.title)} ${blocksText(s.blocks)}`)]));
const fileText = (f: string) => {
  const d = getDoc(f);
  return norm([d.lead, ...d.sections.map((s) => s.blocks)].map((b) => blocksText(b as never)).join(' '));
};

const problems: string[] = [];
let quotes = 0;
const checkRef = (where: string, r: Ref) => {
  quotes++;
  if (!sections.has(r.section)) problems.push(`${where}: section ${r.section} does not exist`);
  const hay = r.file ? fileText(r.file) : sections.get(r.section) ?? '';
  if (!hay.includes(norm(r.quote))) problems.push(`${where}: quote not found in ${r.file ?? `§${r.section}`}: «${r.quote}»`);
};

const exam = getExam();
const count = (set: number, p: string) => exam.questions.filter((q) => q.set === set && q.part === p).length;
const expect: Record<number, Record<string, number>> = {
  1: { mcq: 25, tf: 20, match: 3, scenario: 8, analysis: 5 }, // 95_exam.md
  2: { mcq: 20, tf: 15, match: 3, scenario: 4, analysis: 3 }, // 96_exam_4_6.md
};
for (const [set, parts] of Object.entries(expect))
  for (const [p, n] of Object.entries(parts)) if (count(Number(set), p) !== n) problems.push(`set ${set} ${p}: expected ${n} questions, found ${count(Number(set), p)}`);

// chapters 4–6: every question id has a key entry and every key entry a question (both directions)
const ids46 = new Set(exam.questions.filter((q) => q.set === 2).map((q) => q.id));
for (const [part, qs] of Object.entries(key46 as Record<string, Record<string, unknown>>))
  for (const id of Object.keys(qs)) {
    if (!ids46.has(id)) problems.push(`exam-answers-4-6.json: ${id} has no question in 96_exam_4_6.md`);
    if (!id.startsWith(`c4-6-${part}-`)) problems.push(`exam-answers-4-6.json: ${id} is filed under «${part}»`);
  }
for (const id of ids46) if (!id.startsWith('c4-6-')) problems.push(`${id}: chapters 4–6 ids start with c4-6-`);

// shuffled options: whatever the display order, the correct answer and each explanation stay with their option
let shuffles = 0;
for (const q of exam.questions) {
  if (q.part !== 'mcq') continue;
  const letters = q.options.map((o) => o.letter);
  for (let i = 0; i < 200; i++) {
    const order = shuffle(letters);
    shuffles++;
    for (const l of letters) {
      const shown = shownLetter(order, l);
      if (originalLetter(order, shown) !== l) { problems.push(`${q.id}: shuffled letter ${shown} does not map back to ${l}`); break; }
      if (order[DISPLAY_LETTERS.indexOf(shown)] !== l) problems.push(`${q.id}: option ${l} shown at the wrong position`);
    }
    // the option the learner sees under the correct displayed letter is the keyed option
    const shownCorrect = shownLetter(order, q.correct);
    if (q.options.find((o) => o.letter === originalLetter(order, shownCorrect)) !== q.options.find((o) => o.letter === q.correct))
      problems.push(`${q.id}: the correct answer moved to another option after shuffling`);
  }
}

// academic accuracy notes (LECTURES-4-6-PLAN.md §7): no question in the 4–6 key may rest on these
const key46Text = JSON.stringify(key46);
const FORBIDDEN_46: [RegExp, string][] = [
  [/يُخصم|يخصم/, '5.12: the figure says «يُخصم»; the guide says the PO updates «سجل مواد قيد التوريد»'],
  [/\bForms\b|\bRouting\b|E-Commerce Integration/, 'Forms / Routing / E-Commerce Integration: «غير مطلوب في الاختبار»'],
  [/يتفاعل معها المستخدمون مباشرة|نادرًا ما يتعاملون/, '5.23: never rest a question on one wording alone'],
];
for (const [re, why] of FORBIDDEN_46) if (re.test(key46Text)) problems.push(`exam-answers-4-6.json: ${why}`);
// the percentages the guide calls possible / illustrative are never stated as fixed
for (const pct of ['15%', '30–50%', '25–40%'])
  if (key46Text.includes(pct) && !/محتملة|واردة|توضيحية|ليست ثابتة|لا ثابتة/.test(key46Text.slice(key46Text.indexOf(pct) - 80, key46Text.indexOf(pct) + 120)))
    problems.push(`exam-answers-4-6.json: ${pct} without «محتملة/واردة/توضيحية، ليست ثابتة»`);

for (const q of exam.questions) {
  switch (q.part) {
    case 'mcq': {
      const letters = q.options.map((o) => o.letter);
      if (letters.join('') !== 'أبجد') problems.push(`${q.id}: options are ${letters.join(',')}`);
      if (!letters.includes(q.correct)) problems.push(`${q.id}: correct «${q.correct}» is not an option`);
      const wrong = letters.filter((l) => l !== q.correct).sort().join();
      if (Object.keys(q.distractors).sort().join() !== wrong) problems.push(`${q.id}: distractor explanations ${Object.keys(q.distractors)} ≠ wrong options ${wrong}`);
      if (!q.why) problems.push(`${q.id}: missing why`);
      checkRef(q.id, q.ref);
      break;
    }
    case 'tf':
      if (typeof q.correct !== 'boolean' || !q.why) problems.push(`${q.id}: incomplete`);
      checkRef(q.id, q.ref);
      break;
    case 'match': {
      const ns = q.left.map((l) => l.n).sort().join();
      if (Object.keys(q.pairs).sort().join() !== ns) problems.push(`${q.id}: pairs keys ≠ rows`);
      const used = Object.values(q.pairs).sort().join();
      if (used !== q.right.map((r) => r.letter).sort().join()) problems.push(`${q.id}: each letter must be used exactly once`);
      for (const n of Object.keys(q.pairs)) {
        if (!q.refs[n]) problems.push(`${q.id}/${n}: missing ref`);
        else checkRef(`${q.id}/${n}`, q.refs[n]);
      }
      break;
    }
    default:
      // chapters 1–3: at least three rubric points; chapters 4–6: at least two, weighted (the key's marks)
      if (!q.model || q.rubric.length < (q.set === 1 ? 3 : 2)) problems.push(`${q.id}: model answer or rubric too short`);
      q.rubric.forEach((r, i) => {
        if (r.w !== undefined && !(r.w > 0)) problems.push(`${q.id}/rubric${i + 1}: weight must be positive`);
        checkRef(`${q.id}/rubric${i + 1}`, r.ref);
      });
  }
}

// the per-question key files served to the exam (/keys/<hash>.json) must match the key exactly
const KEYS_DIR = path.resolve('dist/keys');
let keyFiles = 0;
if (fs.existsSync(KEYS_DIR)) {
  for (const q of exam.questions) {
    const file = path.join(KEYS_DIR, `${await keyFileName(q.id)}.json`);
    if (!fs.existsSync(file)) { problems.push(`${q.id}: key file missing (${path.basename(file)})`); continue; }
    if (JSON.stringify(JSON.parse(fs.readFileSync(file, 'utf8'))) !== JSON.stringify(keyFor(q.id))) problems.push(`${q.id}: key file differs from exam-answers.json`);
    keyFiles++;
  }
  const extra = fs.readdirSync(KEYS_DIR).length - keyFiles;
  if (extra > 0) problems.push(`dist/keys: ${extra} file(s) that belong to no question`);
}

if (problems.length) {
  console.error(`exam key: ${problems.length} problem(s)\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`exam key OK: ${exam.questions.length} items — chapters 1–3: 25 MCQ, 20 T/F, 3 matching groups, 8 scenarios, 5 analysis; chapters 4–6 (c4-6-*): 20 MCQ, 15 T/F, 3 matching groups, 4 scenarios, 3 analysis. ${quotes} quotes verified against the content; ${shuffles} shuffles keep every letter with its option${keyFiles ? `; ${keyFiles} key files in dist/keys match` : '; dist/keys not built yet (run npm run build to check the key files)'}.`);
