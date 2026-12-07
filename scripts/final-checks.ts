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

// the answer keys stay out of every page and script: only /keys/<hash>.json (fetched after answering) may hold
// an explanation or a model answer — this covers the confidential 97_exam_4_6_key.md, moved into exam-answers-4-6.json
{
  const squash = (s: string) => s.replace(/\*\*/g, '').replace(/\s+/g, '');
  const secrets = new Set<string>();
  const collect = (v: unknown, k = '') => {
    if (typeof v === 'string') { if (['why', 'model'].includes(k) || /^[أبجد]$/.test(k)) if (squash(v).length >= 25) secrets.add(squash(v)); }
    else if (v && typeof v === 'object') for (const [kk, vv] of Object.entries(v)) collect(vv, kk);
  };
  for (const f of ['src/data/exam-answers.json', 'src/data/exam-answers-4-6.json']) collect(JSON.parse(fs.readFileSync(f, 'utf8')));
  // and the key file's own wording (its «التعليل» cells and model answers)
  // the key's source stays on this machine only (it is git-ignored: the repository is public)
  const KEY_SRC = 'site-kit/content/97_exam_4_6_key.md';
  for (const line of (fs.existsSync(KEY_SRC) ? fs.readFileSync(KEY_SRC, 'utf8') : '').split('\n')) {
    const cells = line.startsWith('|c4-6-') ? line.split('|') : [];
    if (cells[3] && squash(cells[3]).length >= 25) secrets.add(squash(cells[3]));
    const model = line.match(/^- نموذج: (.+)/)?.[1];
    if (model) secrets.add(squash(model).slice(0, 80));
  }
  // an explanation that only repeats the published content (a quote, or a T/F statement) is not a leak
  const CONTENT = 'site-kit/content';
  const corpus = squash(fs.readdirSync(CONTENT).filter((f) => f.endsWith('.md') && !f.startsWith('97_')).map((f) => fs.readFileSync(path.join(CONTENT, f), 'utf8')).join('\n').replace(/\{\{|\}\}/g, ''));
  for (const s of [...secrets]) if (corpus.includes(s)) secrets.delete(s);
  for (const f of files.filter((f) => /\.(html|js)$/.test(f) && !path.relative(DIST, f).replace(/\\/g, '/').startsWith('keys/'))) {
    const text = squash(fs.readFileSync(f, 'utf8').replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))));
    for (const s of secrets) if (text.includes(s)) { problems.push(`answer-key text leaked into ${path.relative(DIST, f)}: «${s.slice(0, 50)}…»`); break; }
  }
  if (fs.readdirSync(DIST, { recursive: true }).some((f) => String(f).includes('97_exam'))) problems.push('97_exam_4_6_key in dist/');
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
