/**
 * Human-readable report of the answer key, for review by the course owner.
 * Usage: tsx scripts/exam-key-report.ts  → writes exam-key-report.md
 */
import fs from 'node:fs';
import { getExam } from '../src/lib/exam';
import { inlineText } from '../src/lib/parser/inline';

const exam = getExam();
const out: string[] = [
  '# تقرير مفتاح إجابات الاختبار التدريبي',
  '',
  'كل إجابة مشتقة من ملفات المحتوى فقط، ومعها اقتباس حرفي ورقم القسم. يتحقق `npm run verify:exam` آليًا من وجود كل اقتباس في قسمه.',
  '',
];
const sec = (s: string) => `§${s}`;

out.push('## القسم الأول: الاختيار من متعدد', '', '|#|الإجابة|السبب|المرجع|', '|---|---|---|---|');
for (const q of exam.questions) if (q.part === 'mcq') {
  const opt = q.options.find((o) => o.letter === q.correct)!;
  out.push(`|${q.n}|(${q.correct}) ${inlineText(opt.text)}|${q.why}|${sec(q.ref.section)}: «${q.ref.quote}»|`);
}
out.push('', '## القسم الثاني: صح أو خطأ', '', '|#|العبارة|الإجابة|السبب|المرجع|', '|---|---|---|---|---|');
for (const q of exam.questions) if (q.part === 'tf') {
  out.push(`|${q.n}|${inlineText(q.text)}|${q.correct ? 'صح' : 'خطأ'}|${q.why}|${sec(q.ref.section)}: «${q.ref.quote}»|`);
}
out.push('', '## القسم الثالث: التوصيل', '');
for (const q of exam.questions) if (q.part === 'match') {
  out.push(`### مجموعة (${q.group})`, '', '|#|البند|الحرف|التعريف/الدور|المرجع|', '|---|---|---|---|---|');
  for (const l of q.left) {
    const letter = q.pairs[l.n];
    const r = q.right.find((x) => x.letter === letter)!;
    out.push(`|${l.n}|${inlineText(l.text)}|${letter}|${inlineText(r.text)}|${sec(q.refs[l.n].section)}|`);
  }
  out.push('');
}
for (const part of ['scenario', 'analysis'] as const) {
  out.push(`## ${part === 'scenario' ? 'القسم الرابع: أسئلة السيناريو' : 'القسم الخامس: أسئلة الفهم والتحليل'}`, '');
  for (const q of exam.questions) if (q.part === part) {
    out.push(`### ${q.n}. ${inlineText(q.text)}`, '', `**نموذج الإجابة:** ${q.model}`, '', '**نقاط التقييم:**');
    q.rubric.forEach((r) => out.push(`- ${r.point} — ${sec(r.ref.section)}: «${r.ref.quote}»`));
    out.push('');
  }
}
fs.writeFileSync('exam-key-report.md', out.join('\n'), 'utf8');
console.log('wrote exam-key-report.md');
