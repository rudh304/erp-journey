/**
 * Chapter 4 labs that classify situations: «طلب تغيير على العقد» (4.5), «قرار الاستعانة بمصادر خارجية»
 * (4.6–4.8) and «اختر الفئة» (4.14–4.17). Every rule and explanation comes from those sections; the
 * organisation cards are a training case and the tier rule is a teaching aid (shown as «معلومة إضافية»).
 */
import { between, pick, rng, shuffled, type LabCase, type Task } from './tasks';

/* ---------- change requests (4.5) ---------- */
export const CHANGE_STEPS = ['توثيق طلب التغيير وسببه', 'تقييم أثره في التكلفة والوقت والأداء', 'اعتماده من أصحاب الصلاحية', 'تحديث الوثائق ذات العلاقة'];

const CHANGE_CASES = [
  { id: 'k1', text: 'صدر نظام جديد لضريبة المبيعات بعد التوقيع، فيلزم تعديل الفاتورة في النظام', bin: 'unforeseen' },
  { id: 'k2', text: 'اقترح المورد تقريرًا يوفّر على رِفد ساعات عمل ويختصر عليه هو الصيانة، بلا تغيير في السعر', bin: 'mutual' },
  { id: 'k3', text: 'اكتُشف أن وحدة القياس في نطاق العمل كُتبت «كرتون» بدل «قطعة» سهوًا', bin: 'error' },
  { id: 'k4', text: 'أراد المورد بعد شهرين «تعديل السعر» بحجة إضافة تقرير بسيط', bin: 'price' },
  { id: 'k5', text: 'طلب المورد رفع مؤشر زمن الاستجابة المتفق عليه من ساعتين إلى يومين لأن فريقه مشغول', bin: 'price' },
  { id: 'k6', text: 'أغلقت شركة الشحن المتفق على الربط معها نشاطها، فيلزم الربط مع شركة بديلة', bin: 'unforeseen' },
];

export function changeCase(seed = 0): LabCase {
  const r = rng(seed + 21);
  const bins = [
    { id: 'unforeseen', label: 'مقبول: ظرف غير متوقع' },
    { id: 'mutual', label: 'مقبول: منفعة متبادلة' },
    { id: 'error', label: 'مقبول: خطأ غير مقصود' },
    { id: 'price', label: 'مرفوض: إعادة تفاوض على السعر أو مؤشرات الأداء' },
  ];
  const why: Record<string, string> = {
    unforeseen: 'التغيير يكون عند الضرورة بسبب ظروف غير متوقعة.',
    mutual: 'التغيير يكون لأسباب ذات منفعة متبادلة.',
    error: 'التغيير يكون لتصحيح أخطاء غير مقصودة.',
    price: 'يجب ألا يكون القصد من التغييرات هو إعادة التفاوض على السعر وإرشادات الأداء الرئيسية.',
  };
  const tasks: Task[] = [
    {
      kind: 'classify', id: 'scope', title: 'هل التغيير مقبول؟', bins,
      prompt: 'طلبات تغيير وصلت بعد توقيع العقد. صنّف كل طلب وفق «نطاق التغيير».',
      items: shuffled(r, CHANGE_CASES).map((c) => ({ ...c, section: '4.5', why: why[c.bin],
        wrong: c.bin === 'price' ? Object.fromEntries(['unforeseen', 'mutual', 'error'].map((b) => [b, `هذا طلب لإعادة التفاوض على السعر أو مؤشرات الأداء، لا ضرورة. ${why.price}`])) : { price: `ليس إعادة تفاوض على السعر؛ ${why[c.bin]}` } })),
      hints: ['«نطاق التغيير»: التغيير عند الضرورة فقط، لا لإعادة التفاوض على السعر.', 'الضرورة ثلاثة أسباب: ظروف غير متوقعة، أو منفعة متبادلة، أو أخطاء غير مقصودة.', '«تعديل السعر بحجة تقرير بسيط» مرفوض: إعادة تفاوض على السعر.'],
    },
    {
      kind: 'choice', id: 'authority', title: 'من يعتمد التغيير؟', section: '4.5',
      prompt: 'طلب مشرف إنتاج من مستشار المورد تقريرًا إضافيًا، فنفّذه المستشار وأرسل فاتورة. من يملك سلطة اعتماد هذا التغيير؟',
      options: shuffled(r, [
        { id: 'a1', text: 'الأشخاص المخولون من الطرفين في العقد', correct: true, why: '' },
        { id: 'a2', text: 'المشرف الذي طلب التقرير', correct: false, why: 'طلبات الموظفين اليومية لا تُفسَّر على أنها موافقات رسمية على زيادة النطاق أو التكلفة.' },
        { id: 'a3', text: 'مستشار المورد الذي نفّذ التقرير', correct: false, why: 'المنفّذ لا يعتمد التغيير؛ العقد يحدد الأشخاص المخولين من الطرفين.' },
        { id: 'a4', text: 'لا أحد؛ العقد يمنع أي تغيير بعد التوقيع', correct: false, why: 'العقد لا يمنع التغيير بل ينظّمه؛ والتغيير عند الضرورة يمر بآلية واضحة.' },
      ]),
      hints: ['سلطة التغيير بند في العقد.', 'العقد يحدد الأشخاص المسؤولين من الجانبين عن إدارة العقد واعتماد تغييراته.', 'ليس من طلب ولا من نفّذ.'],
    },
    {
      kind: 'order', id: 'steps', title: 'رتّب خطوات إدارة التغيير', section: '4.5',
      prompt: 'آلية إدارة تغييرات العقد والمشروع تمر عادة بأربع خطوات. رتّبها.',
      steps: CHANGE_STEPS.map((text, i) => ({ id: `g${i + 1}`, text })),
      hints: ['لا يُعتمد ما لم يُوثَّق ويُقيَّم.', 'وثّق ← قيّم ← اعتمد ← حدّث.', 'الخطوة الأولى: «توثيق طلب التغيير وسببه».'],
    },
  ];
  return { seed, generated: false, tasks, intro: 'بعد التوقيع بدأت طلبات التغيير تصل إلى نورة (المشتريات). قبل أن تصل أي فاتورة إلى ليلى، يمر كل طلب على «نطاق التغيير» و«سلطة التغيير».' };
}

/* ---------- outsourcing (4.6–4.8) ---------- */
const BENEFITS = [
  { id: 'b1', text: 'الجهة المتعاقدة تخدم عدة عملاء وتوزع خبراتها بينهم، فتدفع رِفد مقابل الخدمة بدل إنشاء فريق داخلي كامل', name: 'الاقتصاد وخفض التكلفة' },
  { id: 'b2', text: 'خبير متمرس جدًا في ترحيل البيانات وإعداد التكامل لا يوجد مثله في رِفد', name: 'الخبرة التقنية (عمق المعرفة)' },
  { id: 'b3', text: 'فريق واحد يضم محلل أعمال ومطورًا ومختص قواعد بيانات وخبير تصنيع ومدربًا', name: 'تنوع المهارات (تعدد التخصصات)' },
  { id: 'b4', text: 'تزيد رِفد حجم الخدمة في موسم العودة إلى المدارس وتخفضه بعده وفق الاتفاق', name: 'المرونة وقابلية التوسع' },
  { id: 'b5', text: 'يتفرغ فريق رِفد لجودة الخياطة وسرعة تجهيز الطلبيات', name: 'التركيز على الكفاءات الأساسية' },
  { id: 'b6', text: 'يوسف وحده في تقنية المعلومات ولا يستطيع متابعة التحديثات والإصلاحات المستمرة', name: 'تخفيف أعباء تحديث النظام Upgrade Crunch' },
];
const RISKS = [
  { id: 'x1', text: 'جهة ماهرة جدًا في البرمجة عجزت عن تعديل تقرير طوّره يوسف داخليًا قبل سنوات', name: 'نقص الخبرة (المعرفة بالسياق الداخلي)' },
  { id: 'x2', text: 'فهمت رِفد أن «التقرير الشهري» يشمل كل المتاجر، وفهمه المورد لمتجر واحد', name: 'عدم توافق التوقعات' },
  { id: 'x3', text: 'المورد يرسل تقاريره بأسلوب مختلف ويتخذ القرارات بطريقة لا تناسب رِفد', name: 'التعارض الثقافي' },
  { id: 'x4', text: 'ظهرت تكاليف تنسيق ومراقبة وسفر لم تكن في السعر الأولي', name: 'التكاليف الخفية' },
  { id: 'x5', text: 'حساب الجهة الخارجية يصل إلى بيانات الرواتب مع أنها تصون نظام المخزون فقط', name: 'الأمن والتحكم' },
];

export function outsourcingCase(seed = 0): LabCase {
  const r = rng(seed + 31);
  const tasks: Task[] = [
    {
      kind: 'classify', id: 'br', title: 'فائدة أم خطر؟', prompt: 'مواقف من رِفد عند الاستعانة بجهة خارجية. صنّف كل موقف، ثم اقرأ اسم الفائدة أو الخطر.',
      bins: [{ id: 'b', label: 'فائدة' }, { id: 'x', label: 'خطر' }],
      items: shuffled(r, [
        ...BENEFITS.map((b) => ({ id: b.id, text: b.text, bin: 'b', section: '4.7', why: `فائدة: ${b.name}.` })),
        ...RISKS.map((x) => ({ id: x.id, text: x.text, bin: 'x', section: '4.8', why: `خطر: ${x.name}.` })),
      ]),
      hints: ['الفوائد ست: الاقتصاد، والخبرة التقنية، وتنوع المهارات، والمرونة، والتركيز على الكفاءات الأساسية، وتخفيف أعباء التحديث.', 'المخاطر خمس: نقص الخبرة، وعدم توافق التوقعات، والتعارض الثقافي، والتكاليف الخفية، والأمن والتحكم.', '«تكاليف لم تكن في السعر الأولي» خطر: التكاليف الخفية.'],
    },
    {
      kind: 'classify', id: 'office', title: 'مكتب خلفي أم أمامي؟', prompt: 'الوظائف التي قد تُسند إلى جهة خارجية. صنّفها.',
      bins: [{ id: 'back', label: 'وظائف المكاتب الخلفية' }, { id: 'front', label: 'وظائف المكاتب الأمامية' }],
      items: shuffled(r, [
        { id: 'o1', text: 'الدعم التقني', bin: 'back' }, { id: 'o2', text: 'تطوير البرامج', bin: 'back' }, { id: 'o3', text: 'صيانة النظام', bin: 'back' },
        { id: 'o4', text: 'دعم العملاء', bin: 'front' }, { id: 'o5', text: 'إدارة علاقات العملاء CRM', bin: 'front' }, { id: 'o6', text: 'أتمتة أنشطة المبيعات', bin: 'front' },
      ]).map((o) => ({ ...o, section: '4.6', why: o.bin === 'back' ? 'وظيفة تدعم العمل الداخلي، ولا تتعامل عادة مع العميل مباشرة.' : 'وظيفة ترتبط بالتعامل مع العملاء وخدمتهم.' })),
      hints: ['الخلفية تدعم العمل الداخلي؛ الأمامية تتعامل مع العملاء.', 'اسأل: هل يرى العميل هذه الوظيفة ويتعامل معها؟', '«الدعم التقني» خلفية.'],
    },
    {
      kind: 'classify', id: 'off', title: 'Outsourcing أم Offshoring؟', prompt: 'هل الموقف استعانة بمصادر خارجية فقط، أم إسناد إلى خارج الدولة؟',
      bins: [{ id: 'out', label: 'Outsourcing (جهة خارج المؤسسة)' }, { id: 'offshore', label: 'Offshoring (خارج الدولة)' }],
      items: shuffled(r, [
        { id: 'f1', text: 'تعاقدت رِفد مع شركة في المدينة نفسها لصيانة النظام سنتين', bin: 'out' },
        { id: 'f2', text: 'تعاقدت رِفد مع شركة في دولة أخرى لتطوير تقارير المتجر', bin: 'offshore' },
        { id: 'f3', text: 'أسندت رِفد دعم العملاء إلى مركز اتصال في دولة أخرى', bin: 'offshore' },
        { id: 'f4', text: 'تعاقدت رِفد مع جهة محلية لتدريب الموظفين على النظام', bin: 'out' },
      ]).map((f) => ({ ...f, section: '4.6', why: f.bin === 'out' ? '«خارجية» تعني خارج المؤسسة، لا خارج الدولة بالضرورة.' : 'إسناد العمل إلى جهة خارج الدولة يرتبط بمفهوم Offshoring.',
        wrong: f.bin === 'out' ? { offshore: '«خارجية» في الاستعانة بمصادر خارجية تعني خارج المؤسسة، لا خارج الدولة؛ الجهة هنا في الدولة نفسها.' } : undefined })),
      hints: ['«خارجية» = خارج المؤسسة.', 'Offshoring = خارج الدولة.', 'شركة في المدينة نفسها: Outsourcing.'],
    },
  ];
  return { seed, generated: false, tasks, intro: 'يوسف وحده في قسم تقنية المعلومات، والتوسعة ستضيف متجرًا ومركز توزيع. هل تستعين رِفد بجهة خارجية؟ صنّف المواقف قبل القرار.' };
}

/* ---------- tiers (4.14–4.17) ---------- */
export type Tier = 'I' | 'II' | 'III';
export interface Org { name: string; employees: number; users: number; sites: string; complexity: 'simple' | 'beyond' | 'complex'; tier: Tier }

/**
 * Teaching rule (shown as «معلومة إضافية»), from the descriptions in 4.17: small with simpler needs and
 * under about 30 users → III; medium that outgrew simple packages, limited sites, under about 100 users → II;
 * larger, more complex operations → I. The slide's numbers are approximate, and users ≠ employees.
 */
export function tierFor(users: number, complexity: Org['complexity']): Tier {
  if (complexity === 'complex' || users >= 100) return 'I';
  if (complexity === 'beyond' || users >= 30) return 'II';
  return 'III';
}

const SITES = { simple: 'موقع واحد', beyond: 'عدد محدود من المواقع', complex: 'عدة مواقع في أكثر من دولة' };
const COMPLEXITY = { simple: 'احتياجات أبسط', beyond: 'تجاوزت الحلول البسيطة', complex: 'عمليات أكثر اتساعًا وتعقيدًا' };

export const DEFAULT_ORGS: Org[] = [
  // the trap of 4.17's think box: many employees, few users, simple needs
  { name: 'مصنع نسيج', employees: 500, users: 25, sites: SITES.simple, complexity: 'simple', tier: 'III' },
  // rifd itself (4.17 story): 140 employees, about 60 users after the expansion, one factory and a distribution centre
  { name: 'رِفد بعد التوسعة', employees: 140, users: 60, sites: SITES.beyond, complexity: 'beyond', tier: 'II' },
  { name: 'مجموعة تجزئة إقليمية', employees: 3000, users: 900, sites: SITES.complex, complexity: 'complex', tier: 'I' },
];

export function generateOrgs(seed: number): Org[] {
  if (seed === 0) return DEFAULT_ORGS;
  const r = rng(seed);
  return (['simple', 'beyond', 'complex'] as const).map((complexity, i) => {
    const users = complexity === 'simple' ? between(r, 8, 28) : complexity === 'beyond' ? between(r, 35, 95) : between(r, 150, 1200, 10);
    // employees often far more than users: the classic confusion
    const employees = users * between(r, 2, 12);
    return { name: pick(r, [['ورشة أثاث', 'مكتب هندسي', 'متجر إلكتروني صغير'], ['مصنع أغذية', 'شركة توزيع', 'مستشفى خاص'], ['مجموعة صناعية', 'شركة طيران', 'سلسلة متاجر دولية']][i]), employees, users, sites: SITES[complexity], complexity, tier: tierFor(users, complexity) };
  });
}

export function tiersCase(seed = 0): LabCase {
  const r = rng(seed + 41);
  const orgs = generateOrgs(seed);
  const tierLabel: Record<Tier, string> = { I: 'Tier I', II: 'Tier II', III: 'Tier III' };
  const tasks: Task[] = [
    {
      kind: 'classify', id: 'tier', title: 'اختر الفئة', prompt: 'لكل مؤسسة: اختر الفئة الأقرب لاحتياجاتها وفق الشريحة (الأعداد تقريبية).',
      bins: (['I', 'II', 'III'] as Tier[]).map((t) => ({ id: t, label: tierLabel[t] })),
      items: orgs.map((o, i) => {
        const byEmployees = tierFor(o.employees, o.complexity);
        return {
          id: `g${i}`, bin: o.tier, section: '4.17',
          text: `${o.name}: ${o.employees} موظف، منهم ${o.users} مستخدمًا للنظام، ${o.sites}، ${COMPLEXITY[o.complexity]}`,
          why: `${COMPLEXITY[o.complexity]}، ونحو ${o.users} مستخدمًا ← ${tierLabel[o.tier]}. الحدود تقريبية وليست صارمة.`,
          wrong: byEmployees !== o.tier ? { [byEmployees]: `اعتمدت على عدد الموظفين (${o.employees}). عدد مستخدمي ERP لا يساوي بالضرورة عدد الموظفين؛ المستخدمون هنا ${o.users} فقط.` } : undefined,
        };
      }),
      hints: ['الفئات تُقسَّم وفق حجم المؤسسات وتعقيد احتياجاتها.', 'انظر إلى عدد المستخدمين لا الموظفين: أقل من 30 تقريبًا ← III، أقل من 100 ← II، والعمليات الأكثر اتساعًا ← I.', `«${orgs[0].name}»: ${tierLabel[orgs[0].tier]}.`],
    },
    {
      kind: 'choice', id: 'quality', title: 'لماذا لا نختار Tier I للجميع؟', section: '4.16',
      prompt: 'قال سامي: «Tier I هو الأفضل دائمًا؛ فلنختر موردًا منه». ما ردّك؟',
      options: shuffled(r, [
        { id: 'q1', text: 'التقسيم ليس ترتيبًا للجودة؛ والحل الموجّه للكبرى قد يفرض تكلفة وتعقيدًا لا تحتاجهما مؤسسة صغيرة', correct: true, why: '' },
        { id: 'q2', text: 'صحيح؛ Tier I أعلى جودة، وTier III أقلها', correct: false, why: 'الفئات تساعد على حصر البحث في حلول تناسب حجم المؤسسة وتعقيد احتياجاتها، ولا تعني أن نظامًا أجود من آخر.' },
        { id: 'q3', text: 'صحيح ما دامت الميزانية تسمح', correct: false, why: 'المسألة ليست الميزانية فقط؛ الحل الموجّه للكبرى قد يفرض تعقيدًا لا تحتاجه المؤسسة، ويجب التحقق من ملاءمة الحل المحدد.' },
      ]),
      hints: ['هل الفئة تقيس الجودة أم الحجم والتعقيد؟', 'التقسيم يضيّق البحث، والملاءمة تُتحقق للحل المحدد.', 'التقسيم ليس ترتيبًا للجودة.'],
    },
    {
      kind: 'choice', id: 'share', title: 'مهمة جانبية: اقرأ الحصص السوقية', section: '4.15',
      prompt: 'كما وردت في الشريحة لعام 2024: Microsoft Dynamics 365 نحو 26–27% (عدد العملاء)، وOracle نحو 6.63% (إيرادات تطبيقات ERP). قال سامي: «إذن Microsoft أكبر من Oracle بأربع مرات». هل استنتاجه صحيح؟',
      options: shuffled(r, [
        { id: 's1', text: 'لا؛ يقارن مقياسين مختلفين (عدد العملاء مقابل الإيرادات)، فلا تصلح النسب لترتيب موحد', correct: true, why: '' },
        { id: 's2', text: 'نعم؛ 27 ÷ 6.63 ≈ 4', correct: false, why: 'الجدول يجمع مقاييس مختلفة؛ الحصة من الإيرادات لا تعادل الحصة من عدد العملاء.' },
        { id: 's3', text: 'لا؛ لأن الأرقام قديمة', correct: false, why: 'المشكلة ليست التاريخ؛ بل اختلاف أساس القياس. والأرقام تُعرض كما وردت في الشريحة لعام 2024.' },
      ]),
      hints: ['انظر إلى عمود «أساس القياس».', 'نسبة من العملاء ونسبة من الإيرادات ليستا وحدة واحدة.', 'لا تصلح لترتيب موحد.'],
    },
  ];
  return { seed, generated: seed !== 0, tasks, intro: 'قبل التفاوض، تحدد اللجنة الفئة المناسبة لرِفد ولمؤسسات أخرى. تذكّر: الفئة تضيّق البحث، ولا تقيس الجودة.' };
}
