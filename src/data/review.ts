/**
 * The review page's «تسلسل الأفكار»: the seven steps of «كيف تقرأ هذه الخريطة كقصة واحدة؟»
 * (90_review.md, verbatim) each linked to the sections that teach it. Only the links live here;
 * tests/story.test.ts checks that every section exists.
 */
export const THREAD_REFS: string[][] = [
  ['1.4', '1.8', '1.14', '2.3'],          // المشكلة
  ['1.12', '1.13'],                       // الحل المفاهيمي: التكامل
  ['1.16', '1.17', '1.30'],               // الأداة: ERP
  ['1.20', '1.22', '1.25'],               // طريقة العمل: BPM و BPR
  ['2.8', '2.10', '2.19', '2.21', '2.23'], // التاريخ يفسّر الحاضر
  ['3.7', '3.12', '3.18', '3.26'],        // التطبيق
  ['3.28', '3.32', '3.35', '3.39', '3.43'], // النجاح
];
