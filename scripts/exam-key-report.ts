/**
 * Human-readable report of the answer key, for review by the course owner: chapters 1–3 (95_exam.md)
 * and chapters 4–6 (96_exam_4_6.md, key from 97_exam_4_6_key.md). For chapters 4–6 it also lists
 * the reasons each wrong option is wrong, which were written from the content for the site.
 * Usage: tsx scripts/exam-key-report.ts  → writes exam-key-report.md
 */
import fs from 'node:fs';
import { getExam, getExamTitles, pointWeight, type ExamSet } from '../src/lib/exam';
import { inlineText } from '../src/lib/parser/inline';

const exam = getExam();
const titles = getExamTitles();
const out: string[] = [
  '# تقرير مفتاح إجابات الاختبار التدريبي',
  '',
  'كل إجابة مشتقة من ملفات المحتوى فقط، ومعها اقتباس حرفي ورقم القسم. يتحقق `npm run verify:exam` آليًا من وجود كل اقتباس في قسمه.',
  '',
  '> **للمراجعة في الفصول 4–6:** الإجابات والتعليلات ومعايير التقدير منقولة من `97_exam_4_6_key.md`. أما **أسباب خطأ كل خيار** و**الاقتباس الحرفي** لكل مرجع فكُتبت من المحتوى للموقع (لم تكن في ملف المفتاح)، فراجعيها.',
  '',
];
const sec = (s: string, note?: string) => `§${s}${note ? ` (${note})` : ''}`;

for (const set of [1, 2] as ExamSet[]) {
  const qs = exam.questions.filter((q) => q.set === set);
  out.push(`# ${titles[set]}`, '');
  out.push('## الاختيار من متعدد', '', set === 2 ? '|#|الإجابة|السبب|سبب خطأ الخيارات الأخرى|المرجع|' : '|#|الإجابة|السبب|المرجع|', set === 2 ? '|---|---|---|---|---|' : '|---|---|---|---|');
  for (const q of qs) if (q.part === 'mcq') {
    const opt = q.options.find((o) => o.letter === q.correct)!;
    const wrong = Object.entries(q.distractors).map(([l, t]) => `(${l}) ${t}`).join('<br>');
    out.push(set === 2
      ? `|${q.n}|(${q.correct}) ${inlineText(opt.text)}|${q.why}|${wrong}|${sec(q.ref.section, q.ref.note)}: «${q.ref.quote}»|`
      : `|${q.n}|(${q.correct}) ${inlineText(opt.text)}|${q.why}|${sec(q.ref.section)}: «${q.ref.quote}»|`);
  }
  out.push('', '## صح أو خطأ', '', '|#|العبارة|الإجابة|السبب|المرجع|', '|---|---|---|---|---|');
  for (const q of qs) if (q.part === 'tf') {
    out.push(`|${q.n}|${inlineText(q.text)}|${q.correct ? 'صح' : 'خطأ'}|${q.why}|${sec(q.ref.section, q.ref.note)}: «${q.ref.quote}»|`);
  }
  out.push('', '## التوصيل', '');
  for (const q of qs) if (q.part === 'match') {
    out.push(`### مجموعة (${q.group}): ${inlineText(q.title)}`, '', '|#|البند|الحرف|التعريف/الدور|المرجع|', '|---|---|---|---|---|');
    for (const l of q.left) {
      const letter = q.pairs[l.n];
      const r = q.right.find((x) => x.letter === letter)!;
      out.push(`|${l.n}|${inlineText(l.text)}|${letter}|${inlineText(r.text)}|${sec(q.refs[l.n].section)}: «${q.refs[l.n].quote}»|`);
    }
    out.push('');
  }
  for (const part of ['scenario', 'analysis'] as const) {
    out.push(`## ${part === 'scenario' ? 'أسئلة السيناريو' : 'أسئلة الفهم والتحليل'}`, '');
    for (const q of qs) if (q.part === part) {
      const total = q.rubric.reduce((a, r) => a + pointWeight(r), 0);
      out.push(`### ${q.n}. ${inlineText(q.text)}`, '', `**نموذج الإجابة:** ${q.model}`, '', `**نقاط التقييم** (المجموع ${total}):`);
      q.rubric.forEach((r) => out.push(`- ${r.point}${r.w !== undefined ? ` [${r.w}]` : ''} — ${sec(r.ref.section)}: «${r.ref.quote}»`));
      out.push('');
    }
  }
}
fs.writeFileSync('exam-key-report.md', out.join('\n'), 'utf8');
console.log('wrote exam-key-report.md');
