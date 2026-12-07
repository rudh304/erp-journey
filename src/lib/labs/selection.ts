/**
 * Lab «لجنة الاختيار» (chapter 4): the ten steps (4.3), functional vs technical requirements (4.2),
 * TCO of three offers over the same period (4.3, step 7), and the verbal promise in a draft contract
 * (4.3 step 10, 4.4, 4.5). Rules and explanations come from those sections; the offers' numbers are a
 * training case («حالة تدريبية»).
 */
import { between, fmtNum, pick, rng, shuffled, type LabCase, type Task } from './tasks';

/** The ten steps, verbatim from the step headings of 4.3. */
export const TEN_STEPS = [
  'البحث عن الموردين وجمع المعلومات',
  'تقييم العروض التوضيحية عالية المستوى',
  'تقييم الاحتياجات والمتطلبات',
  'إعداد طلب العطاء أو المقترح',
  'إرسال الطلب إلى الموردين المختارين',
  'تحليل العروض واختيار الأنسب',
  'حساب التكلفة الإجمالية للملكية',
  'تقييم التوسع والمكونات الإضافية',
  'التفاوض مع المورد',
  'شراء النظام',
];

/* ---------- TCO ---------- */
export interface Offer {
  name: string;
  /** license or subscription: once, or per year */
  license: number; licenseYearly: boolean;
  implementation: number;
  migration: number;
  /** training cost the organisation pays if it is not in the offer (0 when included) */
  training: number; trainingIncluded: boolean;
  hostingYearly: number;
  supportYearly: number;
  /** the period the vendor's own total is quoted for */
  quotedYears: number;
}

/** TCO over `years` (4.3: acquisition, implementation, operation and maintenance over the same period). */
export function tco(o: Offer, years: number): number {
  const once = (o.licenseYearly ? 0 : o.license) + o.implementation + o.migration + (o.trainingIncluded ? 0 : o.training);
  const yearly = (o.licenseYearly ? o.license : 0) + o.hostingYearly + o.supportYearly;
  return once + yearly * years;
}
/** The vendor's own total: its quoted period, and without the training it does not include. */
export const quotedTotal = (o: Offer) => tco({ ...o, training: 0 }, o.quotedYears);

/** Recognise the typical TCO mistakes from the learner's number (4.3, step 7). */
export function diagnoseTco(o: Offer, years: number, v: number): string | null {
  const right = tco(o, years);
  const near = (x: number) => Math.abs(v - x) < 0.5;
  if (near(quotedTotal(o)) && (o.quotedYears !== years || !o.trainingIncluded))
    return `هذا مجموع العرض كما قدّمه المورد (${o.quotedYears === years ? 'دون التدريب غير المشمول' : `على ${o.quotedYears} سنوات`}). يجب أن تُحسب العروض على الفترة نفسها (${years} سنوات) وبنطاق خدمات متقارب.`;
  if (!o.trainingIncluded && near(right - o.training)) return 'نسيت التدريب: غير مشمول في هذا العرض، فتتحمله المؤسسة وهو من بنود TCO.';
  if (o.migration > 0 && near(right - o.migration)) return 'نسيت تجهيز البيانات وترحيلها، وهو من بنود TCO.';
  if (near(Math.round(right * 1.15))) return 'أضفت 15% كأنها نسبة ثابتة. الشريحة تورد 15% زيادة محتملة على التكاليف المتوقعة، وليست نسبة ثابتة لكل مشروع؛ احسب TCO أولًا.';
  if (near(tco(o, 1))) return 'حسبت سنة واحدة فقط؛ TCO يشمل سنوات الاستخدام كلها في الفترة المحددة.';
  return null;
}

const NAMES = ['المورد أ', 'المورد ب', 'المورد ج'];

/** Default case: the cheapest license (أ) is not the lowest TCO once training and hourly support are counted. */
export const DEFAULT_OFFERS: Offer[] = [
  { name: 'المورد أ', license: 90_000, licenseYearly: false, implementation: 60_000, migration: 20_000, training: 30_000, trainingIncluded: false, hostingYearly: 12_000, supportYearly: 36_000, quotedYears: 3 },
  { name: 'المورد ب', license: 150_000, licenseYearly: false, implementation: 50_000, migration: 15_000, training: 0, trainingIncluded: true, hostingYearly: 12_000, supportYearly: 18_000, quotedYears: 5 },
  { name: 'المورد ج', license: 40_000, licenseYearly: true, implementation: 45_000, migration: 25_000, training: 20_000, trainingIncluded: false, hostingYearly: 0, supportYearly: 10_000, quotedYears: 5 },
];

export function generateOffers(seed: number): { offers: Offer[]; years: number } {
  if (seed === 0) return { offers: DEFAULT_OFFERS, years: 5 };
  const r = rng(seed);
  const years = pick(r, [3, 4, 5, 6]);
  const offers = NAMES.map((name, i): Offer => {
    const licenseYearly = i === 2 ? true : r() < 0.25;
    const trainingIncluded = r() < 0.4;
    return {
      name,
      license: licenseYearly ? between(r, 20, 60, 5) * 1000 : between(r, 60, 180, 10) * 1000,
      licenseYearly,
      implementation: between(r, 30, 80, 5) * 1000,
      migration: between(r, 10, 30, 5) * 1000,
      training: trainingIncluded ? 0 : between(r, 15, 40, 5) * 1000,
      trainingIncluded,
      hostingYearly: between(r, 0, 20, 2) * 1000,
      supportYearly: between(r, 8, 40, 2) * 1000,
      quotedYears: pick(r, [3, 5].filter((y) => y !== years).concat(years)),
    };
  });
  return { offers, years };
}

const describe = (o: Offer) => [
  `${o.licenseYearly ? 'اشتراك سنوي' : 'ترخيص (مرة واحدة)'}: ${fmtNum(o.license)} ريال${o.licenseYearly ? ' في السنة' : ''}`,
  `التنفيذ والإعداد والتكامل: ${fmtNum(o.implementation)}`,
  `تجهيز البيانات وترحيلها: ${fmtNum(o.migration)}`,
  o.trainingIncluded ? 'التدريب: مشمول' : `التدريب: غير مشمول (تقديره ${fmtNum(o.training)})`,
  `الاستضافة: ${fmtNum(o.hostingYearly)} في السنة`,
  `الدعم والصيانة: ${fmtNum(o.supportYearly)} في السنة`,
  `مجموع العرض كما يقدّمه المورد: ${fmtNum(quotedTotal(o))} على ${o.quotedYears} سنوات`,
].join(' • ');

export function selectionCase(seed = 0): LabCase {
  const r = rng(seed + 11);
  const { offers, years } = generateOffers(seed);
  const best = offers.reduce((a, b) => (tco(b, years) < tco(a, years) ? b : a));
  const cheapestLicense = offers.reduce((a, b) => (b.license * (b.licenseYearly ? years : 1) < a.license * (a.licenseYearly ? years : 1) ? b : a));
  const tasks: Task[] = [
    {
      kind: 'order', id: 'steps', title: 'رتّب الخطوات العشر', section: '4.3',
      prompt: 'رتّب خطوات عملية شراء نظام ERP من البحث حتى الشراء.',
      steps: TEN_STEPS.map((text, i) => ({ id: `s${i + 1}`, text })),
      hints: ['كل خطوة تبني على السابقة: نبحث، ثم نقيّم، ثم نطلب العروض، ثم نحللها، ثم نتفاوض ونشتري.', 'المتطلبات تُحدَّد قبل إعداد طلب العطاء أو المقترح، وTCO يُحسب بعد تحليل العروض.', 'الخطوة الأولى: «البحث عن الموردين وجمع المعلومات»، والأخيرة: «شراء النظام».'],
    },
    {
      kind: 'classify', id: 'req', title: 'صنّف المتطلبات', prompt: 'لجنة رِفد تجمع المتطلبات في وثيقة واحدة. صنّف كل متطلب.',
      bins: [{ id: 'f', label: 'وظيفي' }, { id: 't', label: 'تقني' }],
      items: shuffled(r, [
        { id: 'r1', text: 'إصدار أمر إنتاج وحساب احتياجاته من المواد', bin: 'f', section: '4.2', why: 'المتطلب الوظيفي: ما الذي يجب أن ينجزه النظام في العمل؟' },
        { id: 'r2', text: 'التكامل مع المتجر الإلكتروني', bin: 't', section: '4.2', why: 'المتطلب التقني: الشروط التقنية اللازمة لتشغيل النظام وربطه وحمايته.' },
        { id: 'r3', text: 'تحديد صلاحيات المستخدمين', bin: 't', section: '4.2', why: 'المتطلب التقني: ما يلزم لحماية النظام وتشغيله.' },
        { id: 'r4', text: 'إصدار فاتورة', bin: 'f', section: '3.3', why: 'ما يجب أن يفعله النظام في العمل.' },
        { id: 'r5', text: 'تنبيه عند انخفاض المخزون', bin: 'f', section: '3.3', why: 'ما يجب أن يفعله النظام في العمل.' },
        { id: 'r6', text: 'الدخول الموحد SSO لكل قنوات الوصول', bin: 't', section: '5.6', why: 'آلية دخول تقنية لتشغيل النظام وحمايته، لا عمل ينجزه النظام.' },
      ]),
      hints: ['الوظيفي: ماذا ينجز النظام في العمل؟ التقني: ما شروط تشغيله وربطه وحمايته؟', 'اسأل: هل يصف المتطلب عملًا يؤديه قسم (المبيعات، الإنتاج…)، أم شرطًا للتشغيل والربط والأمان؟', '«إصدار أمر إنتاج وحساب احتياجاته من المواد» وظيفي؛ «التكامل مع المتجر الإلكتروني» تقني.'],
    },
    {
      kind: 'numbers', id: 'tco', title: `احسب TCO على ${years} سنوات`,
      prompt: `ثلاثة عروض. احسب التكلفة الإجمالية للملكية لكل عرض على الفترة نفسها (${years} سنوات) وبالنطاق نفسه، بالريال.`,
      facts: offers.map((o) => `${o.name}: ${describe(o)}`),
      fields: offers.map((o, i) => ({ id: `t${i}`, label: `TCO ${o.name}`, answer: tco(o, years), suffix: 'ريال', section: '4.3', tol: 0.5, diagnose: (v: number) => diagnoseTco(o, years, v) })),
      hints: [
        'TCO: مجموع تكاليف اقتناء النظام وتنفيذه وتشغيله وصيانته خلال فترة محددة، وتُحسب العروض على الفترة نفسها.',
        `التكاليف لمرة واحدة (الترخيص إن لم يكن سنويًا، والتنفيذ، والترحيل، والتدريب غير المشمول) + التكاليف السنوية × ${years}.`,
        `${offers[0].name}: ${fmtNum(tco(offers[0], years))} ريال.`,
      ],
    },
    {
      kind: 'choice', id: 'best', title: 'أي عرض تختار اللجنة؟', section: '4.3',
      prompt: `على ${years} سنوات وبالنطاق نفسه، أي عرض هو الأقل في التكلفة الإجمالية للملكية؟`,
      options: offers.map((o, i) => ({
        id: `o${i}`, text: o.name, correct: o === best,
        why: o === best ? '' : o === cheapestLicense
          ? `${o.name} الأرخص في الترخيص، لكن TCO الخاص به ${fmtNum(tco(o, years))} ريال؛ الأرخص ترخيصًا ليس بالضرورة الأقل تكلفة إجمالية.`
          : `TCO ${o.name} = ${fmtNum(tco(o, years))} ريال، أعلى من ${best.name} (${fmtNum(tco(best, years))}).`,
      })),
      hints: ['قارن مجاميع TCO التي حسبتها، لا أسعار الترخيص.', 'العرض الأقل TCO قد لا يكون الأرخص ترخيصًا.', `ابدأ بمقارنة ${offers[0].name} و${offers[1].name}.`],
    },
    {
      kind: 'classify', id: 'contract', title: 'افحص مسودة العقد', prompt: 'هذه بنود من مسودة العقد. أيها سليم، وأيها يحتاج تعديلًا قبل التوقيع؟',
      bins: [{ id: 'ok', label: 'سليم' }, { id: 'fix', label: 'يحتاج تعديلًا' }],
      items: shuffled(r, [
        { id: 'c1', text: 'تنفيذ أربع جلسات تدريبية لموظفي المشتريات والمخزون، تشمل تنفيذ العمليات المتفق عليها', bin: 'ok', section: '4.4', why: 'تسليم موصوف بصورة يمكن التحقق منها.' },
        { id: 'c2', text: 'تقديم التدريب', bin: 'fix', section: '4.4', why: 'عبارة عامة؛ التسليمات يجب أن توصف بصورة يمكن التحقق منها.' },
        { id: 'c3', text: 'الربط مع شركة الشحن سيضيفه المورد لاحقًا كما وعد مندوبه في الاجتماع', bin: 'fix', section: '4.3', why: 'وعد شفهي: يجب أن يعكس الشراء ما تم الاتفاق عليه؛ فلا تُترك وظيفة أساسية أو خدمة مهمة معتمدة على وعد شفهي.' },
        { id: 'c4', text: 'لكل تسليم موعد محدد', bin: 'ok', section: '4.4', why: 'مواعيد التسليم تساعد على متابعة التقدم ومعرفة التأخير.' },
        { id: 'c5', text: 'يحدد العقد المخولين من الطرفين باعتماد التغييرات', bin: 'ok', section: '4.5', why: 'سلطة التغيير.' },
        { id: 'c6', text: 'يعتمد أي موظف في رِفد طلبات التغيير مباشرة مع مستشار المورد', bin: 'fix', section: '4.5', why: 'طلبات الموظفين اليومية ليست موافقات رسمية على زيادة النطاق أو التكلفة؛ يجب تحديد المخولين.' },
      ]),
      hints: ['العقد يجيب: ماذا سيُسلَّم؟ ومتى؟ وكيف؟ ومن يعتمد التغيير؟', 'ابحث عن عبارة عامة لا يمكن التحقق منها، وعن وعد غير مكتوب، وعن صلاحية تغيير غير محددة.', '«تقديم التدريب» يحتاج تعديلًا: عبارة عامة.'],
    },
  ];
  return {
    seed, generated: seed !== 0, tasks,
    intro: 'لجنة الاختيار في رِفد: نورة (المشتريات) وليلى (المالية) ويوسف (تقنية المعلومات) وسامي وفهد وطارق. هذه المرة نختار المورد للمرحلة الثانية: «حقائب رِفد» والمتجر الإلكتروني ومركز التوزيع.',
  };
}
