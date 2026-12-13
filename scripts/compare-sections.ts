/**
 * Before/after of chosen sections: the version at a git revision (default: the last commit before
 * condensing) against the working copy. Writes Markdown to stdout.
 *   tsx scripts/compare-sections.ts 3.9 3.18 [--rev f0f3cea]
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CONTENT_DIR, listContentFiles } from '../src/lib/content';

const args = process.argv.slice(2);
const rev = args.includes('--rev') ? args[args.indexOf('--rev') + 1] : 'f0f3cea';
const nums = args.filter((a) => /^\d+\.\d+$/.test(a));
const count = (s: string) => s.split(/\s+/).filter(Boolean).length;

function section(text: string, num: string): string {
  const lines = text.replace(/\r/g, '').split('\n');
  const start = lines.findIndex((l) => l.startsWith(`## ${num} `));
  if (start < 0) return '';
  const end = lines.findIndex((l, i) => i > start && /^#{1,2} /.test(l));
  return lines.slice(start, end < 0 ? undefined : end).join('\n').trim();
}

for (const num of nums) {
  const file = listContentFiles().find((f) => section(fs.readFileSync(path.join(CONTENT_DIR, f), 'utf8'), num));
  if (!file) { console.log(`## ${num}: not found\n`); continue; }
  const before = section(execSync(`git show ${rev}:site-kit/content/${file}`, { encoding: 'utf8' }), num);
  const after = section(fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8'), num);
  console.log(`### ${num} — ${count(before)} ← ${count(after)} كلمة\n\n**قبل:**\n\n\`\`\`\n${before}\n\`\`\`\n\n**بعد:**\n\n\`\`\`\n${after}\n\`\`\`\n`);
}
