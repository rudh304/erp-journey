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
  // NUL bytes corrupt Arabic text (seen once with streamed React SSR)
  if (text.includes('\0')) problems.push(`NUL byte in ${path.relative(DIST, f)}`);
}

for (const f of files) {
  const rel = path.relative(DIST, f).replace(/\\/g, '/');
  if (/\.(pdf|docx?)$/i.test(rel) || rel.startsWith('sources/')) problems.push(`restricted file in dist: ${rel}`);
}

// wording from the printed book that means nothing on the site (send answers in the chat, the paper sheet…)
const PAPER_WORDS = ['المحادثة', 'الشات', 'سأصحح', 'أرسل إجاباتك', 'ورقة الإجابة', 'في الورقة', 'هذا الكتاب', 'للطباعة'];
for (const f of files.filter((f) => f.endsWith('.html'))) {
  const text = fs.readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  for (const w of PAPER_WORDS) if (text.includes(w)) problems.push(`paper-book wording «${w}» in ${path.relative(DIST, f)}`);
}

// colours live in src/styles/tokens.css only (print.css forces paper colours; characters carry identity colours)
const SRC = path.resolve('src');
const COLOUR = /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b|\brgba?\(|\bhsla?\(/;
const EXEMPT = ['styles/tokens.css', 'styles/print.css', 'data/characters.ts'];
for (const f of (fs.readdirSync(SRC, { recursive: true }) as string[]).filter((f) => /\.(css|astro|tsx)$/.test(f))) {
  const rel = f.replace(/\\/g, '/');
  if (EXEMPT.includes(rel)) continue;
  fs.readFileSync(path.join(SRC, f), 'utf8').split('\n').forEach((line, i) => {
    // skip URL fragments like href="#s-1-2" and id references
    if (COLOUR.test(line.replace(/["'`]#[\w-]*["'`]|url\(#\w+\)|#\{|&#\w+;/g, ''))) problems.push(`hard-coded colour in src/${rel}:${i + 1}: ${line.trim().slice(0, 90)}`);
  });
}

const pages = files.filter((f) => f.endsWith('.html')).length;
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`final checks ok: ${pages} pages, ${files.length} files; no emoji; no restricted files in dist/`);
