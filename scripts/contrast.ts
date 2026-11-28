/**
 * WCAG contrast of every text/background pair defined in src/styles/tokens.css, light and dark.
 * Writes contrast-report.md and exits non-zero if any pair is below AA (4.5:1 for text).
 * Usage: tsx scripts/contrast.ts
 */
import fs from 'node:fs';

const css = fs.readFileSync('src/styles/tokens.css', 'utf8');
const block = (start: string) => {
  const i = css.indexOf(start);
  if (i === -1) throw new Error(`tokens.css: block "${start}" not found`);
  return css.slice(i, css.indexOf('}', i));
};
const vars = (src: string) => Object.fromEntries([...src.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
const light = vars(block(':root {'));
const dark = { ...light, ...vars(block(':root[data-theme="dark"] {')) };

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const BOXES = ['story', 'term', 'exam', 'compare', 'think', 'example', 'analogy', 'extra', 'link', 'summary'];
const PAIRS: [string, string, string][] = [
  ['النص الأساسي على الخلفية', 'text', 'bg'],
  ['النص الأساسي على الأسطح', 'text', 'surface'],
  ['النص الثانوي على الخلفية', 'muted', 'bg'],
  ['النص الثانوي على الأسطح', 'muted', 'surface'],
  ['النص الثانوي على السطح الثاني', 'muted', 'surface-2'],
  ['العناوين والروابط على الخلفية', 'navy', 'bg'],
  ['العناوين والروابط على الأسطح', 'navy', 'surface'],
  ['روابط عند التمرير', 'blue', 'bg'],
  ['التمييز (ذهبي) نصًا', 'accent-ink', 'bg'],
  ['نص على تعبئة كحلية (أزرار، رؤوس جداول)', 'on-navy', 'navy'],
  ['نص على تعبئة ذهبية (شارات، محطات)', 'on-gold', 'gold'],
  ['المصطلح الإنجليزي على تظليله', 'term', 'term-hl'],
  ['صح على الخلفية', 'ok', 'bg'],
  ['خطأ على الخلفية', 'bad', 'bg'],
  ['صح على خلفيته', 'ok', 'ok-bg'],
  ['خطأ على خلفيته', 'bad', 'bad-bg'],
  ...BOXES.flatMap((b): [string, string, string][] => [
    [`مربع ${b}: النص`, 'text', `${b}-bg`],
    [`مربع ${b}: العنوان والأيقونة`, `${b}-ink`, `${b}-bg`],
  ]),
];

const AA = 4.5;
const fails: string[] = [];
const rows = PAIRS.map(([label, fg, bg]) => {
  const cells = [light, dark].map((t, mode) => {
    if (!t[fg] || !t[bg]) throw new Error(`missing token --${fg} or --${bg}`);
    const r = ratio(t[fg], t[bg]);
    if (r < AA) fails.push(`${mode ? 'داكن' : 'فاتح'} · ${label}: ${r.toFixed(2)}`);
    return `\`${t[fg]}\` / \`${t[bg]}\` → **${r.toFixed(2)}**${r < AA ? ' ✗' : ''}`;
  });
  return `|${label}|${cells.join('|')}|`;
});

const report = [
  '# تقرير التباين (WCAG)',
  '',
  `المصدر: \`src/styles/tokens.css\`. الحد المطلوب للنص: **${AA}:1** (AA). عدد الأزواج: ${PAIRS.length} × وضعان.`,
  '',
  '|الزوج|الوضع الفاتح|الوضع الداكن|',
  '|---|---|---|',
  ...rows,
  '',
  fails.length ? `## أزواج دون الحد\n\n${fails.map((f) => `- ${f}`).join('\n')}` : '**كل الأزواج تحقق AA في الوضعين.**',
  '',
].join('\n');
fs.writeFileSync('contrast-report.md', report);
console.log(`contrast: ${PAIRS.length * 2 - fails.length}/${PAIRS.length * 2} pairs ≥ ${AA}:1 → contrast-report.md`);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
