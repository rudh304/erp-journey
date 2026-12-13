/**
 * Words per chapter (and per section with --sections), against the frozen pre-condensing counts.
 *   tsx scripts/word-count.ts --baseline   freeze the current counts into scripts/words-baseline.json
 *   tsx scripts/word-count.ts [--sections] compare
 * Also flags paragraphs with more than two bold runs (bold is for the one term per paragraph).
 */
import fs from 'node:fs';
import path from 'node:path';
import { CONTENT_DIR, listContentFiles } from '../src/lib/content';

const BASE = 'scripts/words-baseline.json';
const count = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Group key: the chapter digit for chapter files, the file name otherwise. */
const group = (f: string) => (/^[1-6]/.test(f) ? `الفصل ${f[0]}` : f);

function measure() {
  const groups: Record<string, number> = {};
  const sections: Record<string, number> = {};
  const heavy: string[] = [];
  for (const f of listContentFiles()) {
    const text = fs.readFileSync(path.join(CONTENT_DIR, f), 'utf8');
    groups[group(f)] = (groups[group(f)] ?? 0) + count(text);
    let cur = '';
    for (const line of text.split('\n')) {
      const m = line.match(/^## (\d+\.\d+)/);
      if (m) cur = m[1];
      if (cur) sections[cur] = (sections[cur] ?? 0) + count(line);
      if ((line.match(/\*\*/g)?.length ?? 0) / 2 > 2) heavy.push(`${f} ${cur}: ${line.slice(0, 70)}`);
    }
  }
  return { groups, sections, heavy };
}

const now = measure();
if (process.argv.includes('--baseline')) {
  if (fs.existsSync(BASE)) { console.error(`${BASE} exists (the pre-condensing record).`); process.exit(1); }
  fs.writeFileSync(BASE, JSON.stringify({ groups: now.groups, sections: now.sections }, null, 1) + '\n', 'utf8');
  console.log('baseline written');
  process.exit(0);
}
const base = JSON.parse(fs.readFileSync(BASE, 'utf8')) as { groups: Record<string, number>; sections: Record<string, number> };
const row = (k: string, b: number, a: number) => `|${k}|${b.toLocaleString('en')}|${a.toLocaleString('en')}|${b ? Math.round((1 - a / b) * 100) : 0}%|`;
console.log('|الجزء|قبل|بعد|الخفض|\n|---|---|---|---|');
let tb = 0, ta = 0;
for (const k of Object.keys(base.groups)) {
  const b = base.groups[k], a = now.groups[k] ?? 0;
  tb += b; ta += a;
  console.log(row(k, b, a));
}
console.log(row('المجموع', tb, ta));
if (process.argv.includes('--sections')) {
  const only = process.argv.find((a) => /^\d$/.test(a));
  console.log('\n|القسم|قبل|بعد|الخفض|\n|---|---|---|---|');
  for (const k of Object.keys(base.sections).filter((s) => !only || s.startsWith(`${only}.`))) console.log(row(k, base.sections[k], now.sections[k] ?? 0));
}
if (process.argv.includes('--bold')) console.log(`\nفقرات فيها أكثر من مقطعين عريضين: ${now.heavy.length}\n${now.heavy.join('\n')}`);
