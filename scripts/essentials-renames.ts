/**
 * Essentials changed on purpose while condensing, per file: { old text: new text }.
 * coverage-check accepts the new text in place of the old and lists every entry in coverage-report.md.
 * `{ dropped: reason }` is for a table column header whose table was merged, the label of an example
 * bullet or practice row (a Rifd illustration, not course content) whose example was cut, or wording the
 * course corrected on purpose (PROMPT-polish.md rule 3: the four agreed formulations).
 */
export type Rename = string | { dropped: string };

const MERGED_SDLC = { dropped: 'جدولا مراحل SDLC دُمجا في جدول واحد بعمود «السؤال»' };
const RIFD_PRACTICE = { dropped: 'جدول تطبيق «من المسؤول في رِفد؟» حُذف؛ جدول الأدوار الستة باقٍ' };
const SOURCE_LABEL = { dropped: 'عنوان يشير إلى المصدر («مثال المحاضرة/الدليل»)؛ المثال نفسه باقٍ' };
const SOURCE_COLUMNS = { dropped: 'عمودا «نص المحاضرة» و«الشرح المبسط» دُمجا في عمود واحد' };

export const RENAMES: Record<string, Record<string, Rename>> = {
  '11_ch1b.md': {
    'في المقابل، التخصيص المفرط': 'التخصيص المفرط ليس خيارًا آمنًا', // the bullet became a «انتبهي» box
  },
  '12_ch1c.md': {
    'التكامل يعني': 'مصدر واحد وتنسيق واحد وهيكل واحد',
    'سهولة التخزين دون تكرار': 'تُخزَّن دون تكرار',
    'مثال المحاضرة': SOURCE_LABEL,
    'مثال الدليل': SOURCE_LABEL,
    'المنافع تتحقق بالمواءمة. المصطلح': 'المنافع تتحقق بالمواءمة',
  },
  '21_ch2b.md': {
    'نص المحاضرة': 'المعنى',
    'الشرح المبسط': SOURCE_COLUMNS,
    'خفض المخزون لا يعني جعله صفرًا': 'خفض المخزون لا يعني الصفر',
    'مثال الدليل في رِفد': SOURCE_LABEL,
  },
  '30_ch3a.md': {
    'الوصف (كما في المحاضرة)': 'الوصف',
    'المرحلة وسؤالها': MERGED_SDLC,
    'مثال من رِفد': MERGED_SDLC,
    '1. التخطيط — لماذا نحتاج النظام؟': 'لماذا نحتاج النظام؟',
    '2. التحليل — ماذا نحتاج من النظام؟': 'ماذا نحتاج من النظام؟',
    '3. التصميم — كيف سيكون الحل؟': 'كيف سيكون الحل؟',
    '4. التنفيذ — كيف نجهّز الحل؟': 'كيف نجهّز الحل؟',
    '5. التشغيل — كيف نشغّل فعليًا؟': 'كيف نشغّل فعليًا؟',
    '6. الصيانة — كيف نحافظ على كفاءته (نحسّن)؟': 'كيف نحافظ على كفاءته (نحسّن)؟',
    'يكمن سر نجاح التطبيق في': 'سر نجاح التطبيق',
  },
  '31_ch3b.md': {
    'مثال يجمع الفكرة': { dropped: 'مثال رِفد الجامع للمتطلبات الثلاثة حُذف؛ كل متطلب بقي بمثاله في الجدول' },
  },
  '33_ch3d.md': {
    // question labels of «مهم للاختبار» bullets: the answers moved into the section's own list
    'لماذا ننظر إلى المؤسسة كلها؟': 'في سياق المؤسسة بأكملها',
    'والمورد شريك طويل الأجل؟': 'مورد يُصبح شريكًا لفترة طويلة',
    'لماذا يشارك المستخدمون والمديرون؟': 'لأن الجاهزية ليست تقنية فقط',
    'كيف يؤثر الدعم في قبول النظام؟': 'الاستجابة الفعالة',
    'عند تقييم جاهزية مشروع ERP لبدء التشغيل': 'عند تقييم الجاهزية',
    // the two vendor-criteria tables became one: official criterion | practical question
    'معايير تقييم المورد (1)': { dropped: 'جدولا معايير المورد دُمجا في جدول «المعيار | السؤال العملي»' },
    'معايير تقييم المورد (2)': { dropped: 'جدولا معايير المورد دُمجا في جدول «المعيار | السؤال العملي»' },
    'الوظائف والوحدات': 'وظائف أو وحدات الأعمال التي يدعمها برنامجهم',
    'استمرارية المورد': 'الجدوى المالية للبائع',
    'الدعم والتدريب': 'خدمة العملاء ودعم مركز المساعدة',
    'التكلفة الإجمالية للملكية TCO': 'التكلفة الإجمالية للملكية',
    'نقطة مهمة': 'Go-Live ليس Big Bang', // the bullet became a «انتبهي» box
  },
  '34_ch3e.md': {
    // 3.29: the bullet list and its table said the same; the table keeps the official wording
    'فرق متقاطعة الوظائف': 'فرق متعددة الوظائف',
    'تغطية الموارد': 'تغطية مهام الموظفين',
    // 3.30: the explanation list merged into the official list
    'قيادة واضحة وقوية': 'قيادة قوية',
    'خطة تنفيذ مفهومة': 'خطة تنفيذ واضحة ومفهومة',
    'مراقبة الميزانية': 'مراقبة دقيقة للميزانية',
    // 3.31: «lecture text | plain explanation» became one «responsibility» column
    'نص المحاضرة': 'المسؤولية',
    'الشرح المبسط': SOURCE_COLUMNS,
    // 3.31: the Rifd «who handles it?» practice table was cut (the roles table above is unchanged)
    'الموقف': RIFD_PRACTICE,
    'الدور الأقرب لمعالجته': RIFD_PRACTICE,
    'اعتماد زيادة كبيرة في الميزانية': RIFD_PRACTICE,
    'حسم خلاف حول سياسة اعتماد المشتريات': RIFD_PRACTICE,
    'متابعة تأخر اختبار وحدة المشتريات': RIFD_PRACTICE,
    'تجهيز الموظفين لطريقة الموافقات الجديدة': RIFD_PRACTICE,
    '«المستودع سيستخدم أجهزة مسح الباركود»': RIFD_PRACTICE,
  },
  '35_ch3f.md': {
    // 3.39 and 3.43: «lecture text | plain explanation» became one «description» column
    'نص المحاضرة': 'الوصف',
    'الشرح المبسط': SOURCE_COLUMNS,
    // 3.37, 3.40, 3.41: the explanation list merged into the official list
    'إشراك المتأثرين بالتغيير في التخطيط': 'إشراك الأشخاص المتأثرين بالتغيير في التخطيط',
    'إبقاء قنوات التواصل مفتوحة': 'إبقاء قنوات الاتصال مفتوحة',
    'قياس التقبّل قبل التطبيق وأثناءه وبعده': 'قياس مستوى تقبّل الموظفين قبل التطبيق وأثناءه وبعده',
    'مدة التطبيق (زمن التثبيت)': 'زمن التثبيت',
    'أولًا: الاستشاريون': 'تكلفة الاستشاريين',
    'ثانيًا: الموظفون الداخليون': 'تكلفة الموارد البشرية الداخلية',
  },
  '40_ch4a.md': {
    // 4.5: the lecture bullets and the explanation table said the same; one table keeps both
    'قبول العقد': 'قبول التسليمات',
  },
  '41_ch4b.md': {
    'الأنظمة أو عائلات المنتجات المذكورة في الشريحة': 'الأنظمة أو عائلات المنتجات',
    'أساس القياس الموضح في الشريحة': 'أساس القياس',
    'الوصف الوارد في الشريحة': 'الوصف',
    'الشركات متوسطة الحجم': 'متوسطة', // 4.17: the bullets merged into the size table
    // 4.7 and 4.8: one table per list, labelled with the lecture's own names
    '3. تنوع المهارات Breadth of Skills': 'تنوع المهارات (نطاق المهارات)',
    '4. المرونة وقابلية التوسع Scalability': 'المرونة/القابلية للتوسع',
    '6. تخفيف أعباء تحديث النظام Upgrade Crunch': 'حل مشكلة تحديث النظام',
    '1. نقص الخبرة Lack of Expertise': 'فقدان الخبرة (نقص الخبرة)',
    '2. عدم توافق التوقعات Misaligned Expectations': 'تضارب التوقعات',
    '3. التعارض الثقافي Culture Clash': 'تضارب ثقافي',
  },
  '42_ch4c.md': {
    'ما ورد في الشريحة': 'المضمون',
    'مرونة التكوين والتخصيص': 'مرونة عالية في التخصيص والتكوين',
    'SOX — 2002': 'قانون اتحادي أمريكي صدر عام 2002', // 4.28: the compare box repeated the law table
    'HIPAA — 1996': 'صدر في الولايات المتحدة عام 1996',
  },
  '50_ch5a.md': {
    // 5.5, 5.6, 5.10: each lecture list had a guide table saying the same; one list or table keeps the lecture labels
    'مثال من الدليل': SOURCE_LABEL,
    'ترجمة أهداف المؤسسة إلى وظائف': 'ترجمة الرؤية إلى وظائف',
    'تنظيم وظائف النظام': 'تنظيم الطبقات',
    'تحديد التكامل بين الوحدات': 'تحديد التكامل',
    'تحديد الأدوار والصلاحيات': 'الحوكمة والضوابط',
    'الوصول إلى النظام': 'العرض والتفاعل',
    'الربط والحماية': 'التكامل والبنية التحتية',
    'في بيئة محلية': 'المحلية',
    'في بيئة سحابية': 'السحابية',
    'الوظيفة': { dropped: 'عنوان عمود في جدول «الدليل» للقسم 5.5، دُمج في قائمة المحاضرة' },
    'الشرح (الدليل)': 'ما تحدده',
  },
  '51_ch5b.md': {
    // rule 3: a purchase order creates «مواد قيد التوريد»; the figure text that deducted stock is dropped
    "Save record in 'Requisitions' → Reduce quantity in 'Inventory'": { dropped: 'الصيغة المعتمدة: أمر الشراء يُنشئ «مواد قيد التوريد» ولا يخصم من المخزون' },
    // 5.19: the four bullet blocks and the comparison table said the same; one table keeps them
    'تنقسم إلى': 'طبقة العميل',
    'تتكون من 3 طبقات هي': 'طبقة الويب',
    'يمكن أن تضم 4 طبقات أو أكثر': '4 طبقات أو أكثر',
    'متعددة (N)': 'متعددة الطبقات',
  },
  '52_ch5c.md': {
    'من أهم الأدوات المستخدمة في هذه الطبقة': 'من أهم أدواتها',
    // 5.24: the lecture bullets, the guide table and the compare box became one table
    'الشرح (الدليل)': 'الشرح',
    'الاتصال المباشر عبر JDBC (Java Database Connectivity)': 'الاتصال المباشر',
    'الربط عبر البرمجيات الوسيطة Middleware': 'التكامل عبر Middleware',
    'JDBC (مباشر)': 'الاتصال المباشر',
    'Middleware (وسيط)': 'طبقة وسيطة',
    'طبقة التطبيقات أعمق وأغنى تكامل': 'أعمق وأغنى تكامل',
    '25%': '25–40%',
    'وهنا تبرز أهمية التخطيط للشبكة': 'التخطيط للشبكة',
  },
};
