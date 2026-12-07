/**
 * The interactive mind map. Branch titles and items are taken verbatim from
 * site-kit/diagrams/mindmap.png (8 branches around the ERP centre); `refs` link to sections.
 */
export interface MindItem { text: string; refs: string[]; note?: string }
export interface MindBranch { id: string; title: string; lecture: number; color: string; items: MindItem[] }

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

/**
 * Chapters 4–6 (site-kit/diagrams/l456_mindmap.png): three branches of eight items, verbatim from the
 * image, around «نختار ← نبني ← نمتد». `note` adds what the image leaves out (shown on /map only).
 */
export const CENTER_4_6 = { title: 'المرحلة الثانية', en: 'Chapters 4–6', ar: 'نختار ← نبني ← نمتد', refs: ['4.1', '5.1', '6.1'] };

export const BRANCHES_4_6: MindBranch[] = [
  { id: 'choose', title: 'الفصل 4: الاختيار والموردون', lecture: 4, color: 'term', items: [
    { text: 'البرنامج × المورد', refs: ['4.1', '4.2'] },
    { text: 'الخطوات العشر + RFB/RFP', refs: ['4.3'] },
    { text: 'TCO (15% محتملة)', refs: ['4.3'], note: '15% زيادة محتملة على التكاليف المتوقعة، وليست نسبة ثابتة لكل مشروع' },
    { text: 'العقد: ماذا؟ متى؟ كيف؟', refs: ['4.4'] },
    { text: 'القبول وسلطة التغيير', refs: ['4.5'] },
    { text: 'Outsourcing: 6 فوائد • 5 مخاطر', refs: ['4.6', '4.7', '4.8'] },
    { text: 'الموردون الخمسة • الحصص • Tiers', refs: ['4.13', '4.14', '4.15', '4.16', '4.17'], note: 'الحصص كما وردت في الشريحة لعام 2024، ولا تصلح لترتيب الشركات لأنها مقاييس مختلفة' },
    { text: 'العولمة • SaaS • SOX/HIPAA • Blockchain', refs: ['4.25', '4.26', '4.28', '4.30', '4.31'] },
  ] },
  { id: 'build', title: 'الفصل 5: البنية التقنية', lecture: 5, color: 'compare', items: [
    { text: 'الوحدة × النظام', refs: ['5.2'] },
    { text: 'المنطقية (كيف) × المادية (أين)', refs: ['5.4', '5.5', '5.6', '5.7'] },
    { text: 'العرض • التطبيقات • البيانات', refs: ['5.9', '5.11', '5.18'] },
    { text: 'On-Premises × Cloud', refs: ['5.10'] },
    { text: 'أحادية • ثنائية • ثلاثية • N', refs: ['5.19', '5.20'] },
    { text: 'DAL • Data Dictionary • Exception Reports', refs: ['5.21', '5.22'] },
    { text: 'API • JDBC • Middleware', refs: ['5.24', '5.25'] },
    { text: 'التطبيقات × البوابة • الشبكة • BI', refs: ['5.26', '5.28', '5.29', '5.30'] },
  ] },
  { id: 'extend', title: 'الفصل 6: سلسلة الإمداد', lecture: 6, color: 'example', items: [
    { text: 'SCM: تخطيط • تنفيذ • متابعة', refs: ['6.2'] },
    { text: 'سلسلة القيمة (بورتر)', refs: ['6.3'] },
    { text: 'الكفاءة × الاستجابة', refs: ['6.4', '6.5'] },
    { text: '6 محركات • 3 تدفقات • 4 عمليات', refs: ['6.6', '6.7', '6.8'] },
    { text: 'ERP (معاملات) × SCM (قرار)', refs: ['6.9'] },
    { text: 'EAI: جامعة الطائف • المؤسسة التجارية', refs: ['6.10', '6.11'] },
    { text: 'مقاييس الأداء الأربعة', refs: ['6.12'] },
    { text: 'JIT يقلل WIP', refs: ['6.13'], note: 'الشريحة تقول «القضاء على» المخزون تحت التشغيل، والدليل يقول «تقليل»' },
  ] },
];
