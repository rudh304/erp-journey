import type { BoxType } from '../lib/parser/types';

/** Labels come from the book's own «دليل المربعات الملوّنة» (00_intro.md). Icons per the spec. */
export const BOX_META: Record<BoxType, { label: string; icon: string; use?: string }> = {
  story:   { label: 'مشهد من الشركة', icon: 'MessagesSquare' },
  term:    { label: 'المصطلح الأكاديمي', icon: 'BookMarked' },
  exam:    { label: 'مهم للاختبار', icon: 'Target' },
  compare: { label: 'فرق دقيق', icon: 'Scale' },
  think:   { label: 'سؤال تفكيري', icon: 'Lightbulb' },
  example: { label: 'مثال تطبيقي', icon: 'FlaskConical' },
  analogy: { label: 'تشبيه', icon: 'Sparkles' },
  extra:   { label: 'معلومة إضافية — ليست من المحتوى المقرر', icon: 'Info' },
  link:    { label: 'حلقة الربط', icon: 'Link2' },
  summary: { label: 'خلاصة', icon: 'ListChecks' },
  trap:    { label: 'انتبهي', icon: 'TriangleAlert' },
};
