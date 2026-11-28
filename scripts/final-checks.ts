/**
 * Static checks on the built site (PLAN.md §10.6 and §12). Run after `astro build`.
 * - no emoji in any page or client bundle
 * - restricted material (sources/, the .docx, PDFs) is not in dist/
 */
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
if (!fs.existsSync(DIST)) throw new Error('dist/ not found: run `npm run build` first');

const files = (fs.readdirSync(DIST, { recursive: true }) as string[]).map((f) => path.join(DIST, f)).filter((f) => fs.statSync(f).isFile());
const problems: string[] = [];

// Extended_Pictographic also matches ©/®/™ and a few arrows; emoji presentation is what we must avoid.
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️/gu;
for (const f of files.filter((f) => /\.(html|js|css)$/.test(f))) {
  const text = fs.readFileSync(f, 'utf8');
  const hits = [...new Set(text.match(EMOJI) ?? [])];
  if (hits.length) problems.push(`emoji in ${path.relative(DIST, f)}: ${hits.join(' ')}`);
}

for (const f of files) {
  const rel = path.relative(DIST, f).replace(/\\/g, '/');
  if (/\.(pdf|docx?)$/i.test(rel) || rel.startsWith('sources/')) problems.push(`restricted file in dist: ${rel}`);
}

const pages = files.filter((f) => f.endsWith('.html')).length;
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`final checks ok: ${pages} pages, ${files.length} files; no emoji; no restricted files in dist/`);
