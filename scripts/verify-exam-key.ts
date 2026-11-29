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
const count = (p: string) => exam.questions.filter((q) => q.part === p).length;
const expect = { mcq: 25, tf: 20, match: 3, scenario: 8, analysis: 5 };
for (const [p, n] of Object.entries(expect)) if (count(p) !== n) problems.push(`${p}: expected ${n} questions, found ${count(p)}`);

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
      if (!q.model || q.rubric.length < 3) problems.push(`${q.id}: model answer or rubric too short`);
      q.rubric.forEach((r, i) => checkRef(`${q.id}/rubric${i + 1}`, r.ref));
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
console.log(`exam key OK: ${exam.questions.length} items (25 MCQ, 20 T/F, 3 matching groups, 8 scenarios, 5 analysis), ${quotes} quotes verified against the content${keyFiles ? `; ${keyFiles} key files in dist/keys match` : '; dist/keys not built yet (run npm run build to check the key files)'}.`);
