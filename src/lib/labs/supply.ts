/**
 * Chapter 6 labs: «موسم الحقائب» (6.3, 6.5–6.8), «مسار EAI» (6.9–6.11) and «حاسبة المقاييس» (6.12).
 * Rules and explanations come from those sections. The drivers simulator is illustrative (a teaching
 * aid shown with «حالة تدريبية»): it shows the direction of each trade-off described in 6.6, not real costs.
 */
import { between, fmtNum, rng, shuffled, type LabCase, type NumberField, type Task } from './tasks';
import { NOUNS, formatCount } from '../arabic';

/* ---------- the drivers simulator (6.5, 6.6) ---------- */
export type DriverId = 'facility' | 'safety' | 'shipping' | 'sharing' | 'suppliers' | 'discount';
export interface Driver { id: DriverId; driver: string; label: string; levels: string[]; effect: string; section: string }

/** Each lever is a decision from the «القرار وأثره في حالة رفد» column of 6.6. */
export const DRIVERS: Driver[] = [
  { id: 'facility', driver: 'المرافق', label: 'مركز توزيع قريب من المتاجر', levels: ['لا', 'نعم'], section: '6.6',
    effect: 'يختصر مركز توزيع قريب من المتاجر زمن التسليم، ويضيف تكلفة تشغيل موقع آخر.' },
  { id: 'safety', driver: 'المخزون', label: 'المخزون الاحتياطي من الحقائب الجاهزة', levels: ['منخفض', 'متوسط', 'مرتفع'], section: '6.6',
    effect: 'يساعد المخزون الاحتياطي على مواجهة ارتفاع الطلب، وتزداد معه تكلفة التخزين.' },
  { id: 'shipping', driver: 'النقل', label: 'تكرار الشحن إلى المتاجر', levels: ['أسبوعي', 'مرتان أسبوعيًا', 'يومي'], section: '6.6',
    effect: 'يختصر النقل السريع زمن التسليم، وقد يخفض تجميع الشحنات تكلفة النقل لكل حقيبة.' },
  { id: 'sharing', driver: 'المعلومات', label: 'مشاركة بيانات مبيعات المتاجر', levels: ['لا', 'نعم'], section: '6.6',
    effect: 'المعلومات أقوى محرك: بيانات مبيعات المتاجر وأرصدة المخزون وتوقعات الطلب تحدد ما يُشترى ومتى، وأي المتاجر تحتاج إعادة تزويد.' },
  { id: 'suppliers', driver: 'التوريد', label: 'توزيع شراء السحّابات على موردين', levels: ['مورد واحد', 'موردان'], section: '6.6',
    effect: 'توزيع شراء السحّابات على موردين يقلل الاعتماد على مورد واحد.' },
  { id: 'discount', driver: 'التسعير', label: 'خصم للطلبات المبكرة', levels: ['لا', 'نعم'], section: '6.6',
    effect: 'خصم للطلبات المبكرة يوزّع الطلب قبل ذروة الموسم.' },
];
export type Levers = Record<DriverId, number>;
export const DEFAULT_LEVERS: Levers = { facility: 0, safety: 0, shipping: 0, sharing: 0, suppliers: 0, discount: 0 };

/**
 * Illustrative indices (0–100), the direction of every effect as 6.6 describes it: cost rises with a
 * second site, safety stock and frequent shipping; service rises with them too. Sharing data, two
 * suppliers and an early-order discount raise service without much cost (fewer urgent shipments,
 * less dependence on one supplier, demand spread before the peak).
 */
export function simulate(l: Levers, peak = true): { cost: number; service: number } {
  let cost = 30 + l.facility * 16 + l.safety * 10 + l.shipping * 12 + l.sharing * 3 + l.suppliers * 4 + l.discount * 5;
  let service = (peak ? 30 : 55) + l.facility * 14 + l.safety * 9 + l.shipping * 10 + l.sharing * 12 + l.suppliers * 5 + l.discount * 8;
  // information reduces urgent shipments: frequent shipping costs less when demand is shared early
  if (l.sharing && l.shipping) cost -= 4 * l.shipping;
  cost = Math.max(0, Math.min(100, cost));
  service = Math.max(0, Math.min(100, service));
  return { cost, service };
}

/* ---------- classifiers: flows, processes, value chain ---------- */
export function seasonCase(seed = 0): LabCase {
  const r = rng(seed + 81);
  const tasks: Task[] = [
    {
      kind: 'classify', id: 'flows', title: 'صنّف التدفقات', prompt: 'في موسم الحقائب: أي تدفق يمثّل كل موقف؟',
      bins: [{ id: 'product', label: 'تدفق المنتج' }, { id: 'info', label: 'تدفق المعلومات' }, { id: 'money', label: 'التدفقات المالية' }],
      items: shuffled(r, [
        { id: 'w1', text: 'شحن 200 حقيبة من مركز التوزيع إلى متجر', bin: 'product' },
        { id: 'w2', text: 'إرجاع عميل لحقيبة تالفة', bin: 'product' },
        { id: 'w3', text: 'وصول طلب العميل إلى المتجر، وتحديث حالة التسليم', bin: 'info' },
        { id: 'w4', text: 'مشاركة المتجر بيانات مبيعاته مع رِفد', bin: 'info' },
        { id: 'w5', text: 'الاتفاق على أن يدفع الموزّع خلال 30 يومًا', bin: 'money' },
        { id: 'w6', text: 'انتقال ملكية الحقائب إلى الموزّع عند خروجها من المصنع', bin: 'money' },
      ]).map((x) => ({ ...x, section: '6.7', why: {
        product: 'تدفق المنتج: حركة البضائع من المورد إلى العميل، ويشمل أيضًا عمليات الإرجاع وخدمات العملاء بعد البيع.',
        info: 'تدفق المعلومات: نقل أوامر العملاء وتحديثات حالة التسليم.',
        money: 'التدفقات المالية: شروط الائتمان، وجداول الدفع، وترتيبات الشحن، وترتيبات ملكية البضائع.',
      }[x.bin]!, wrong: x.bin === 'money' ? { info: 'جداول الدفع وترتيبات ملكية البضائع من التدفقات المالية، لا تدفق المعلومات.' } : undefined })),
      hints: ['ثلاثة تدفقات: المنتج، والمعلومات، والمالي.', 'ما الذي يتحرك؟ حقيبة؟ بيانات؟ أم دفع وملكية وائتمان؟', 'الإرجاع جزء من تدفق المنتج.'],
    },
    {
      kind: 'classify', id: 'processes', title: 'العمليات الأربع', prompt: 'لكل نشاط في رِفد: أي عملية من عمليات سلسلة الإمداد؟',
      bins: [{ id: 'proc', label: 'المشتريات' }, { id: 'out', label: 'الاستعانة بمصادر خارجية والشراكات' }, { id: 'mfg', label: 'إدارة تدفق التصنيع' }, { id: 'ful', label: 'تنفيذ الطلبات' }],
      items: shuffled(r, [
        { id: 'p1', text: 'تحدد رِفد احتياجاتها من الأقمشة والسحّابات، وتصدر أوامر الشراء وتتابع وصول المواد', bin: 'proc' },
        { id: 'p2', text: 'تتعاقد رِفد مع شركة شحن لتوزيع الحقائب', bin: 'out' },
        { id: 'p3', text: 'تخطط رِفد لكميات الإنتاج وتوقيت إرسال الحقائب إلى قنوات التوزيع', bin: 'mfg' },
        { id: 'p4', text: 'يطلب متجر 200 حقيبة، فتتحقق رِفد من الكمية المتاحة وتحجزها، ثم تجهز الشحنة', bin: 'ful' },
      ]).map((x) => ({ ...x, section: '6.8', why: 'من أمثلة حالة «رفد» في 6.8.' })),
      hints: ['المشتريات، والاستعانة والشراكات، وتدفق التصنيع، وتنفيذ الطلبات.', 'شراء مواد؟ تعاقد مع شريك؟ تخطيط إنتاج؟ أم معالجة طلب عميل؟', '«يطلب متجر 200 حقيبة…» تنفيذ الطلبات.'],
    },
    {
      kind: 'classify', id: 'chain', title: 'أنشطة سلسلة القيمة', prompt: 'صنّف أنشطة رِفد: أساسية أم داعمة؟',
      bins: [{ id: 'primary', label: 'نشاط أساسي' }, { id: 'support', label: 'نشاط داعم' }],
      items: shuffled(r, [
        { id: 'v1', text: 'استلام لفائف القماش وتخزينها', bin: 'primary', why: 'لوجستيات داخلية: استقبال وتخزين المواد الخام.' },
        { id: 'v2', text: 'خياطة الحقائب', bin: 'primary', why: 'العمليات: تحويل المواد الخام إلى منتجات نهائية.' },
        { id: 'v3', text: 'شحن الحقائب للمتاجر', bin: 'primary', why: 'لوجستيات خارجية: توزيع المنتجات إلى العملاء.' },
        { id: 'v4', text: 'حملة ترويج «حقائب رِفد» قبل الموسم', bin: 'primary', why: 'التسويق والمبيعات: الترويج للمنتج وبيعه.' },
        { id: 'v5', text: 'تدريب عمّال الخياطة الجدد', bin: 'support', why: 'إدارة الموارد البشرية: التوظيف والتدريب والتطوير.' },
        { id: 'v6', text: 'شراء آلة خياطة', bin: 'support', why: 'المشتريات: شراء المعدات والخدمات والمواد.' },
        { id: 'v7', text: 'تطوير نظم المعلومات', bin: 'support', why: 'تطوير التكنولوجيا: البحث والتطوير ونظم المعلومات.' },
      ]).map((x) => ({ ...x, section: '6.3' })),
      hints: ['الأساسية ترتبط مباشرة بإنتاج المنتج وتقديمه؛ الداعمة تساندها.', 'الأساسية خمس: لوجستيات داخلية، وعمليات، ولوجستيات خارجية، وتسويق ومبيعات، وخدمات.', '«خياطة الحقائب» نشاط أساسي (العمليات).'],
    },
  ];
  return { seed, generated: false, tasks, intro: 'قبل موسم العودة إلى المدارس بستة أسابيع. جرّب المحركات الستة أولًا، ثم صنّف التدفقات والعمليات وأنشطة سلسلة القيمة.' };
}

/* ---------- EAI path (6.9–6.11) ---------- */
export const SYSTEMS = ['IMS', 'PMS', 'IRS', 'SMS', 'FMS'] as const;
export type Sys = (typeof SYSTEMS)[number];
export const SYSTEM_NAME: Record<Sys, string> = { IMS: 'نظام المخزون', PMS: 'نظام المشتريات', IRS: 'نظام سجلات الأصناف', SMS: 'نظام إدارة الموردين', FMS: 'نظام الشؤون المالية' };
/** 6.11, the four steps, with who sends to whom. */
export const EAI_STEPS: { step: string; from: Sys[]; to: Sys[] }[] = [
  { step: 'اكتشاف الحاجة إلى الشراء', from: ['IMS'], to: ['PMS'] },
  { step: 'إصدار أمر الشراء', from: ['IRS', 'SMS'], to: ['PMS'] },
  { step: 'استلام الشحنة', from: ['IMS'], to: ['PMS', 'FMS'] },
  { step: 'معالجة الفاتورة', from: ['FMS'], to: ['FMS'] },
];

export function eaiCase(seed = 0): LabCase {
  const r = rng(seed + 91);
  const sysBins = SYSTEMS.map((s) => ({ id: s, label: `${s} (${SYSTEM_NAME[s]})` }));
  const tasks: Task[] = [
    {
      kind: 'order', id: 'cycle', title: 'رتّب دورة الشراء', section: '6.11',
      prompt: 'رتّب خطوات دورة الشراء الأربع في المؤسسة التجارية.',
      steps: EAI_STEPS.map((s, i) => ({ id: `e${i + 1}`, text: s.step })),
      hints: ['من الحاجة إلى الدفع.', 'الحاجة ← الأمر ← الاستلام ← الفاتورة.', 'الخطوة الأولى: «اكتشاف الحاجة إلى الشراء».'],
    },
    {
      kind: 'classify', id: 'sender', title: 'من يرسل في كل خطوة؟', prompt: 'لكل رسالة: من النظام المرسل؟',
      bins: sysBins,
      items: shuffled(r, [
        { id: 'x1', text: 'الخطوة 1: رمز الصنف والكمية المقترحة إلى نظام المشتريات، عندما ينخفض الرصيد عن حد إعادة الطلب', bin: 'IMS', why: 'نظام المخزون (IMS) يرسل رمز الصنف والكمية المقترحة إلى نظام المشتريات (PMS).' },
        { id: 'x2', text: 'الخطوة 2: وصف الصنف ووحدة الشراء إلى نظام المشتريات', bin: 'IRS', why: 'يسترجع PMS وصف الصنف ووحدة الشراء من نظام سجلات الأصناف (IRS).' },
        { id: 'x3', text: 'الخطوة 2: بيانات الموردين المعتمدين إلى نظام المشتريات', bin: 'SMS', why: 'وبيانات الموردين المعتمدين من نظام إدارة الموردين (SMS).' },
        { id: 'x4', text: 'الخطوة 3: الكمية المستلمة والمقبولة إلى المشتريات والشؤون المالية', bin: 'IMS', why: 'يسجّل IMS الكمية المستلمة والمقبولة، ويحدّث الرصيد، ويرسل بيانات الاستلام إلى PMS وFMS.' },
        { id: 'x5', text: 'الخطوة 4: مطابقة فاتورة المورد مع أمر الشراء ومحضر الاستلام وجدولة السداد', bin: 'FMS', why: 'يطابق نظام الشؤون المالية (FMS) الفاتورة مع أمر الشراء ومحضر الاستلام، ثم يسجّلها ويجدول سدادها عند التطابق.' },
      ]).map((x) => ({ ...x, section: '6.11', wrong: { PMS: 'نظام المشتريات (PMS) يستقبل في هذه الخطوة؛ والسؤال عن المرسل. لا تعكس اتجاه الرسالة.' } })),
      hints: ['المخزون يكتشف الحاجة ويسجل الاستلام، والمالية تطابق الفاتورة.', 'PMS يستقبل في الخطوتين 1 و2.', 'الخطوة 1: المرسل IMS.'],
    },
    {
      kind: 'classify', id: 'roles', title: 'SCM أم ERP أم EAI؟', prompt: 'في هذا المسار: من يؤدي كل دور؟',
      bins: [{ id: 'scm', label: 'SCM' }, { id: 'erp', label: 'ERP' }, { id: 'eai', label: 'EAI' }],
      items: shuffled(r, [
        { id: 'y1', text: 'قرار إعادة التوريد', bin: 'scm', why: 'يدعم SCM قرارات إعادة التوريد واختيار المورد.' },
        { id: 'y2', text: 'اختيار المورد', bin: 'scm', why: 'يدعم SCM قرارات إعادة التوريد واختيار المورد.' },
        { id: 'y3', text: 'تسجيل معاملات الشراء والاستلام والفوترة', bin: 'erp', why: 'يدعم ERP تسجيل معاملات الشراء والاستلام والفوترة.' },
        { id: 'y4', text: 'تبادل البيانات بين الأنظمة وربط المعاملات برمز الصنف ورقم أمر الشراء', bin: 'eai', why: 'يتيح EAI تبادل البيانات بين الأنظمة وربط المعاملات باستخدام رمز الصنف ورقم أمر الشراء.' },
      ]).map((x) => ({ ...x, section: '6.11', wrong: x.bin === 'scm' ? { erp: 'ERP يسجّل المعاملات، أما القرار (كم نشتري، وممن) فيدعمه SCM: حديثًا يركز SCM على الأداء والقرار، وERP على المعاملات.' } : undefined })),
      hints: ['حديثًا: SCM للأداء والقرار، وERP للمعاملات، وEAI للربط.', 'قرار؟ تسجيل؟ أم نقل بيانات بين الأنظمة؟', '«قرار إعادة التوريد» ← SCM.'],
    },
  ];
  return { seed, generated: false, tasks, intro: 'تكليف 6.11: مؤسسة تجارية فيها خمسة أنظمة (IMS وPMS وIRS وSMS وFMS). تتبّع دورة الشراء عبر EAI.' };
}

/* ---------- metrics calculator (6.12) ---------- */
export interface MetricsInput {
  payDay: number; collectDay: number;       // cash-to-cash
  orders: number; fullFirst: number;        // initial fill rate
  orderDay: number; receiveDay: number;     // initial order lead time
  shipments: number; onTime: number;        // on-time performance
  logistics: number; sales: number;         // logistics cost as % of sales
}
/** The guide's own examples (6.12): 20 days, 90%, 5 days, 95%, 5%. */
export const DEFAULT_METRICS: MetricsInput = { payDay: 1, collectDay: 21, orders: 20, fullFirst: 18, orderDay: 3, receiveDay: 8, shipments: 20, onTime: 19, logistics: 10_000, sales: 200_000 };

export const metricsOf = (m: MetricsInput) => ({
  cash: m.collectDay - m.payDay,
  fill: (m.fullFirst / m.orders) * 100,
  lead: m.receiveDay - m.orderDay,
  onTime: (m.onTime / m.shipments) * 100,
  logistics: (m.logistics / m.sales) * 100,
});

export function generateMetrics(seed: number): MetricsInput {
  if (seed === 0) return DEFAULT_METRICS;
  const r = rng(seed);
  const payDay = between(r, 1, 10);
  const orders = between(r, 10, 50);
  const shipments = between(r, 10, 40);
  const orderDay = between(r, 1, 12);
  const sales = between(r, 100, 500, 50) * 1000;
  return {
    payDay, collectDay: payDay + between(r, 12, 45),
    orders, fullFirst: between(r, Math.ceil(orders * 0.6), orders),
    orderDay, receiveDay: orderDay + between(r, 2, 14),
    shipments, onTime: between(r, Math.ceil(shipments * 0.6), shipments),
    logistics: Math.round(sales * between(r, 2, 12) / 100), sales,
  };
}

const ratioDiag = (num: number, den: number, what: string) => (v: number) => {
  if (Math.abs(v - (num / den) * 100) < 0.06) return null; // the right answer (e.g. 100% when num = den)
  if (Math.abs(v - (den / num) * 100) < 0.6) return `قلبت البسط والمقام: ${what}.`;
  if (Math.abs(v - num / den) < 0.006) return 'هذه نسبة عشرية؛ اضربها في 100 لتكون نسبة مئوية.';
  return null;
};
const daysDiag = (from: number, to: number) => (v: number) => (v === from - to ? `طرحت الأيام بالعكس: المدة = اليوم ${to} − اليوم ${from}، وهي موجبة.` : null);

export function metricsCase(seed = 0): LabCase {
  const r = rng(seed + 101);
  const m = generateMetrics(seed);
  const x = metricsOf(m);
  const fields: NumberField[] = [
    { id: 'cash', label: 'دورة النقد إلى النقد', answer: x.cash, suffix: 'يوم', section: '6.12', diagnose: daysDiag(m.payDay, m.collectDay) },
    { id: 'fill', label: 'معدل التعبئة الأولي', answer: Math.round(x.fill * 10) / 10, suffix: '%', tol: 0.1, section: '6.12', diagnose: ratioDiag(m.fullFirst, m.orders, 'الطلبات الملبّاة كاملة من الشحنة الأولى ÷ كل الطلبات') },
    { id: 'lead', label: 'المهلة الزمنية لأمر الشراء الأولي', answer: x.lead, suffix: 'يوم', section: '6.12', diagnose: daysDiag(m.orderDay, m.receiveDay) },
    { id: 'onTime', label: 'الأداء في الوقت المحدد', answer: Math.round(x.onTime * 10) / 10, suffix: '%', tol: 0.1, section: '6.12', diagnose: ratioDiag(m.onTime, m.shipments, 'الشحنات في موعدها ÷ كل الشحنات') },
    { id: 'logistics', label: 'التكلفة اللوجستية كنسبة من المبيعات', answer: Math.round(x.logistics * 10) / 10, suffix: '%', tol: 0.1, section: '6.12', diagnose: ratioDiag(m.logistics, m.sales, 'تكلفة اللوجستيات ÷ المبيعات') },
  ];
  const tasks: Task[] = [
    {
      kind: 'numbers', id: 'calc', title: 'احسب المقاييس', prompt: 'احسب مقاييس أداء سلسلة الإمداد من بيانات رِفد (النسب مقرّبة إلى رقم عشري واحد).',
      facts: [
        `دفعت رِفد للمورد يوم ${m.payDay}، وحصّلت قيمة البيع يوم ${m.collectDay} من الشهر نفسه.`,
        `الطلبات التي لبّاها المورد كاملة من أول شحنة لكل طلب: ${m.fullFirst} من أصل ${formatCount(m.orders, NOUNS.order)}.`,
        `أصدرت رِفد الأمر يوم ${m.orderDay}، واستلمت كامل الكمية يوم ${m.receiveDay} من الشهر نفسه.`,
        `وصلت ${formatCount(m.onTime, NOUNS.shipment)} في موعدها من أصل ${formatCount(m.shipments, NOUNS.shipment)}.`,
        `تكلفة اللوجستيات ${fmtNum(m.logistics)} ريال، والمبيعات ${fmtNum(m.sales)} ريال.`,
      ],
      fields,
      hints: [
        'دورة النقد: من دفع ثمن المواد إلى تحصيل قيمة البيع. التعبئة الأولية: الطلبات الملبّاة كاملة من الشحنة الأولى. المهلة: من الأمر إلى الاستلام الكامل.',
        'الأيام: اليوم المتأخر − اليوم المبكر. النسب: الجزء ÷ الكل × 100.',
        `دورة النقد إلى النقد = ${m.collectDay} − ${m.payDay} = ${formatCount(x.cash, NOUNS.day)}.`,
      ],
    },
    {
      kind: 'classify', id: 'kind', title: 'كفاءة أم استجابة؟', prompt: 'لأي فئة ينتمي كل مقياس؟',
      bins: [{ id: 'eff', label: 'مقاييس الكفاءة' }, { id: 'resp', label: 'مقاييس الاستجابة' }],
      items: shuffled(r, [
        { id: 'k1', text: 'إجمالي التكلفة اللوجستية كنسبة مئوية من المبيعات', bin: 'eff' },
        { id: 'k2', text: 'نسبة تكلفة التوزيع إلى تكاليف حمل/الاحتفاظ بالمخزون', bin: 'eff' },
        { id: 'k3', text: 'الربح التشغيلي لكل موظف', bin: 'eff' },
        { id: 'k4', text: 'متوسط زمن معالجة طلب العميل', bin: 'resp' },
        { id: 'k5', text: 'متوسط زمن الرد على استفسارات العملاء', bin: 'resp' },
      ]).map((k) => ({ ...k, section: '6.12',
        why: k.bin === 'eff' ? 'مقاييس الكفاءة تبيّن تكلفة تشغيل السلسلة ومدى كفاءة استخدام مواردها.' : 'مقاييس الاستجابة تبيّن سرعة التعامل مع طلبات العملاء وجودة الاستجابة والقدرة على التكيف.',
        wrong: { [k.bin === 'eff' ? 'resp' : 'eff']: k.bin === 'eff' ? 'خلطت بين الكفاءة والاستجابة: هذا مقياس تكلفة وموارد (الكفؤة ← أقل تكلفة إجمالية).' : 'خلطت بين الكفاءة والاستجابة: هذا مقياس سرعة وخدمة (الفعالة ← مستوى خدمة مرتفع).' } })),
      hints: ['الكفاءة = تكلفة وموارد؛ الاستجابة = سرعة وجودة الخدمة.', 'السلسلة الكفؤة تحقق أقل تكلفة إجمالية، والفعالة مستوى خدمة مرتفعًا.', '«التكلفة اللوجستية كنسبة من المبيعات» من مقاييس الكفاءة.'],
    },
  ];
  return { seed, generated: seed !== 0, tasks, intro: 'انتهى موسم العودة إلى المدارس، ونورة تعرض لوحة المؤشرات. احسب بنفسك قبل أن ترى النتائج.' };
}
