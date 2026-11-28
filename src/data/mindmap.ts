/**
 * The interactive mind map. Branch titles and items are taken verbatim from
 * site-kit/diagrams/mindmap.png (8 branches around the ERP centre); `refs` link to sections.
 */
export interface MindItem { text: string; refs: string[] }
export interface MindBranch { id: string; title: string; lecture: 1 | 2 | 3; color: string; items: MindItem[] }

export const CENTER = {
  title: 'ERP',
  en: 'Enterprise Resource Planning',
  ar: 'عقل تشغيلي مشترك للمؤسسة',
  refs: ['1.2', '1.16'],
};

/** Order = reading order of the original image (right → left, top → bottom in RTL). */
export const BRANCHES: MindBranch[] = [
  { id: 'problem', title: 'المشكلة', lecture: 1, color: 'exam', items: [
    { text: 'تعقيد المؤسسة واختلاف المستويات', refs: ['1.4', '1.5', '1.6', '1.7'] },
    { text: 'الصوامع الوظيفية Functional Silos', refs: ['1.8', '2.3'] },
    { text: 'البيانات المجزأة Fragmented Data', refs: ['1.14'] },
    { text: 'حالة نماء للتجزئة', refs: ['1.15'] },
  ] },
  { id: 'what', title: 'ما هو ERP؟', lecture: 1, color: 'term', items: [
    { text: 'حزمة تطبيقات متكاملة', refs: ['1.2', '1.16'] },
    { text: 'قاعدة بيانات مشتركة SSOT', refs: ['1.12', '1.13'] },
    { text: 'وحدات Modules + قواعد أعمال', refs: ['1.16', '1.30'] },
    { text: 'الهيكل والمستودع المركزي', refs: ['1.17'] },
  ] },
  { id: 'process', title: 'العمليات', lecture: 1, color: 'compare', items: [
    { text: 'Business Process / O2C', refs: ['1.18'] },
    { text: 'BPM: As-Is ← To-Be + KPI', refs: ['1.22', '1.23', '1.24'] },
    { text: 'BPR: إعادة تصميم جذرية', refs: ['1.25', '1.26'] },
    { text: 'Configuration مقابل Customization', refs: ['1.19', '1.20', '1.21'] },
  ] },
  { id: 'value', title: 'القيمة والتحديات', lecture: 1, color: 'example', items: [
    { text: 'المزايا الأربع الرئيسية', refs: ['1.28'] },
    { text: 'الوحدات الخمس', refs: ['1.30'] },
    { text: 'القيمة الاستراتيجية', refs: ['1.31'] },
    { text: 'فرص وتحديات تقنية وإدارية', refs: ['1.32', '1.33'] },
  ] },
  { id: 'evolution', title: 'التطور', lecture: 2, color: 'analogy', items: [
    { text: 'Pre-ERP: المخزون', refs: ['2.8'] },
    { text: 'MRP: MPS + BOM + Inventory', refs: ['2.10', '2.15', '2.16', '2.17', '2.18'] },
    { text: 'MRP II: موارد + تكاليف + What-if', refs: ['2.19', '2.20'] },
    { text: 'ERP ثم ERP II الممتدة', refs: ['2.21', '2.22', '2.23', '2.25'] },
  ] },
  { id: 'lifecycle', title: 'دورة الحياة', lecture: 3, color: 'story', items: [
    { text: 'SDLC مقابل ERPLC', refs: ['3.2', '3.4', '3.20'] },
    { text: 'المستويات الثلاثة للتنفيذ', refs: ['3.6'] },
    { text: 'الاستراتيجيات: شاملة / Vanilla / منتصف الطريق', refs: ['3.7', '3.8', '3.9', '3.10'] },
    { text: 'المراحل الخمس', refs: ['3.12', '3.13', '3.14', '3.15', '3.16', '3.17'] },
  ] },
  { id: 'transition', title: 'الانتقال والتشغيل', lecture: 3, color: 'term', items: [
    { text: 'Phased • Pilot • Parallel • Big Bang', refs: ['3.18'] },
    { text: 'Go-Live Readiness', refs: ['3.25'] },
    { text: 'Stabilization (90 يومًا)', refs: ['3.26', '3.27'] },
    { text: 'اختيار البرمجيات والمورد + TCO', refs: ['3.21', '3.22', '3.23', '3.24'] },
  ] },
  { id: 'management', title: 'الإدارة والتحديات', lecture: 3, color: 'exam', items: [
    { text: 'إدارة المشروع والأدوار الستة', refs: ['3.28', '3.29', '3.30', '3.31'] },
    { text: 'مثلث النطاق-الوقت-الموارد', refs: ['3.32'] },
    { text: 'CMM وإدارة التغيير', refs: ['3.33', '3.35', '3.36', '3.37'] },
    { text: 'التحديات الأربعة واستراتيجيتا المواجهة', refs: ['3.39', '3.40', '3.41', '3.42', '3.43'] },
  ] },
];
