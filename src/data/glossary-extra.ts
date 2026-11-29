/**
 * Glossary additions beyond table «ب» of 90_review.md (which stays untouched):
 *  - SPLITS: combined rows broken into one card per part (the flashcards use the parts),
 *  - ADDITIONS: exam-relevant terms missing from the table.
 * Every `ar` and `def` is copied verbatim from its section (checked by tests/story.test.ts).
 * `note: 'example'` = the section gives an example rather than a definition;
 * `note: 'nearest'` = no explicit definition in the content, this is the closest description.
 */
export interface ExtraTerm { en: string; ar: string; def: string; section: string; note?: 'example' | 'nearest' }

export const SPLITS: Record<string, ExtraTerm[]> = {
  'As-Is / To-Be': [
    { en: 'As-Is', ar: 'الوضع الحالي', section: '1.22', def: 'رسم خريطة الوضع الحالي As-Is — وتُستخدم أساسًا لتحديد جوانب التحسين: الاختناقات وفرص التحسين.' },
    { en: 'To-Be', ar: 'الوضع المستهدف', section: '1.22', def: 'تصميم الوضع المستهدف To-Be.' },
  ],
  'Schedule / Budget / Scope Risk': [
    { en: 'Schedule Risk', ar: 'خطر الجدول الزمني', section: '3.4', note: 'example', def: 'خطّطنا لتشغيل النظام خلال ستة أشهر، لكن المشروع استغرق تسعة أشهر بسبب تأخر تجهيز البيانات أو اتخاذ القرارات' },
    { en: 'Budget Risk', ar: 'خطر الميزانية', section: '3.4', note: 'example', def: 'حددنا ميزانية للمشروع، ثم احتجنا إلى استشارات وتعديلات وتدريب إضافي، فزادت التكلفة' },
    { en: 'Scope Risk', ar: 'خطر النطاق', section: '3.4', def: 'النطاق يعني الأعمال والوظائف التي اتفقنا على تنفيذها.' },
  ],
  'Alignment / Modification': [
    { en: 'Alignment', ar: 'التكييف', section: '3.9', def: 'نكيّف إجراءات العمل لتناسب النظام القياسي.' },
    { en: 'Modification', ar: 'التعديل', section: '3.9', def: 'نغيّر البرنامج نفسه ليلبي احتياجًا خاصًا.' },
  ],
  'Patch / Upgrade': [
    { en: 'Patch', ar: 'التصحيح', section: '3.17', def: 'يعالج مشكلة أو ثغرة محددة عادةً.' },
    { en: 'Upgrade', ar: 'الترقية', section: '3.17', def: 'تنقل النظام إلى إصدار أحدث، وقد تضيف وظائف وتحسينات أوسع.' },
  ],
  'Phased / Pilot / Parallel / Big Bang': [
    { en: 'Phased', ar: 'المقاربة المرحلية', section: '3.18', def: 'نطبّق النظام تدريجيًا على مراحل، بدل الانتقال الكامل دفعة واحدة.' },
    { en: 'Pilot', ar: 'المقاربة التجريبية', section: '3.18', def: 'نختار جزءًا محدودًا لتجربة التطبيق قبل تعميمه.' },
    { en: 'Parallel', ar: 'المقاربة المتوازية', section: '3.18', def: 'نُشغّل النظام القديم والجديد معًا لفترة محددة، حتى نتحقق من نتائج النظام الجديد قبل الاستغناء عن القديم.' },
    { en: 'Big Bang', ar: 'مقاربة الانفجار الكبير', section: '3.18', def: 'نحدد موعدًا للانتقال، ثم نوقف استخدام النظام القديم ضمن نطاق التحول، ونبدأ العمل على النظام الجديد مباشرة.' },
  ],
  'Audit Support / Data Repair': [
    { en: 'Audit Support', ar: 'دعم التدقيق', section: '3.27', def: 'نتحقق من أن العمليات والبيانات والنتائج صحيحة، وأن الانتقال لم يضعف جودة البيانات.' },
    { en: 'Data Repair', ar: 'إصلاح البيانات', section: '3.27', def: 'نعالج الأخطاء التي كشفها التدقيق، مثل تكرار عميل أو ربط صنف بوحدة قياس خاطئة، ونراجع سبب الخطأ حتى لا يتكرر.' },
  ],
  'Software Installation / Implementation': [
    { en: 'Software Installation', ar: 'التثبيت', section: '3.38', def: 'يعني تجهيز البرنامج وبيئته تقنيًا، بحيث يعمل ويمكن الوصول إليه.' },
    { en: 'Implementation', ar: 'التنفيذ', section: '3.38', def: 'أوسع من التثبيت؛ يشمل التهيئة، وتجهيز البيانات، والتكامل، والاختبار، وتكييف الإجراءات، وتدريب المستخدمين، والانتقال إلى العمل الفعلي.' },
  ],
};

export const ADDITIONS: ExtraTerm[] = [
  { en: 'Order to Cash', ar: 'من الطلب إلى التحصيل', section: '1.18', def: 'تسجيل الطلب. التحقق من السعر والائتمان والمخزون. التجهيز والشحن. إصدار الفاتورة. التحصيل وإغلاق الطلب.' },
  { en: 'Uniform Database', ar: 'قاعدة بيانات موحدة', section: '1.28', def: 'مصدر واحد للبيانات' },
  { en: 'Business Process Integration', ar: 'تكامل عمليات الأعمال', section: '1.28', def: 'ربط العمليات بين الأقسام' },
  { en: 'Process Automation', ar: 'أتمتة العمليات', section: '1.28', def: 'تقليل العمل اليدوي' },
  { en: 'SCM', ar: 'إدارة سلسلة التوريد', section: '1.30', def: 'الإشراف على تدفق البضائع من المواد الخام إلى التسليم' },
  { en: 'Customer Relationship Management (CRM)', ar: 'إدارة علاقات العملاء', section: '1.30', def: 'إدارة طلبات العملاء وتتبعهم وإعداد التقارير' },
  { en: 'B2B', ar: 'التبادل بين الشركات', section: '2.23', note: 'nearest', def: 'توسعت أنظمة ERP II اليوم لتشمل تكامل الأنظمة بين المؤسسات، مما يوفر دعمًا خلفيًا لوظائف الأعمال الإلكترونية مثل التبادل بين الشركات (B2B) وتبادل البيانات الإلكتروني (EDI).' },
  { en: 'EDI', ar: 'تبادل البيانات الإلكتروني', section: '2.23', note: 'nearest', def: 'توسعت أنظمة ERP II اليوم لتشمل تكامل الأنظمة بين المؤسسات، مما يوفر دعمًا خلفيًا لوظائف الأعمال الإلكترونية مثل التبادل بين الشركات (B2B) وتبادل البيانات الإلكتروني (EDI).' },
  { en: 'Functional Requirement', ar: 'متطلب وظيفي', section: '3.3', def: 'ما يجب أن يفعله النظام، مثل إصدار فاتورة أو تنبيه عند انخفاض المخزون.' },
  { en: 'Non-functional Requirement', ar: 'متطلب غير وظيفي', section: '3.3', def: 'مستوى الجودة أو القيود المطلوبة، مثل السرعة، وحماية البيانات، وسهولة الاستخدام.' },
  { en: 'Comprehensive ERP Integration Plan', ar: 'استراتيجية خطة تكامل ERP الشاملة', section: '3.8', def: 'يُشار إليها أحيانًا باسم «التنفيذ المُبسَّط»، وهي النهج الأكثر تكلفة والأطول زمنيًا.' },
  { en: 'Legacy Systems', ar: 'أنظمة الإرث', section: '3.8', def: 'أنظمة الإرث هي الأنظمة السابقة الموجودة في المؤسسة، وقد نحتاج إلى تعديلها أو تجهيزها للتكامل' },
  { en: 'Top Management Commitment', ar: 'التزام الإدارة العليا', section: '3.29', def: 'الدعم يظهر في تخصيص الموارد، واعتماد القرارات، وحل الخلافات، ومتابعة المشروع.' },
  { en: 'Cross-functional Teams', ar: 'فرق متعددة الوظائف', section: '3.29', def: 'الفريق يضم ممثلين من أقسام مختلفة؛ لأن النظام سيخدم هذه الأقسام ويربطها.' },
  { en: 'Owners', ar: 'المالكون', section: '3.31', def: 'مسؤولون عن اتخاذ قرارات الإدارة العليا، وتحديد النطاق الشامل والميزانية، والإشراف على المشروع' },
  { en: 'Project Executive', ar: 'المسؤول التنفيذي للمشروع', section: '3.31', def: 'يشرف على أنشطة المشروع، ويحل المشكلات على مستوى السياسات، ويضمن أن قرارات الأعمال تدعم أهداف المشروع' },
  { en: 'Project Manager', ar: 'مدير المشروع', section: '3.31', def: 'يدير الجوانب اليومية للمشروع، ويضمن اتباع خطة المشروع، وإعداد تقارير حالة المشروع' },
  { en: 'Change Management Lead', ar: 'قائد إدارة التغيير', section: '3.31', def: 'ينسّق جهود إدارة التغيير الشاملة، ويشمل ذلك التدريب والاتصالات والاحتياجات الأخرى لإدارة التغيير' },
  { en: 'Technical Infrastructure Team Lead', ar: 'قائد فريق البنية التحتية التقنية', section: '3.31', def: 'مسؤول عن البنية التحتية التقنية الشاملة، بما في ذلك الشبكات والأجهزة' },
  { en: 'Project Management Triangle', ar: 'مثلث إدارة المشروع', section: '3.32', def: 'يوضح مثلث إدارة المشروع التوازن الأساسي لإدارة المشاريع. أي تغيير في أحد جوانب المثلث يتطلب تغييرًا في جانب واحد أو أكثر.' },
];
