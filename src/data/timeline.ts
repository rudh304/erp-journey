/**
 * Story timeline: the eight stations of phase one (from PROMPT.md) and six of phase two («حقائب رِفد»). Each station covers a
 * contiguous range of sections, so its colour follows the learner's finished sections.
 * The one-line captions are story framing (shown with the «من وحي الحكاية» badge).
 */
import type { ChapterNum } from '../lib/content';

export interface Station {
  id: string;
  label: string;
  caption: string;
  icon: string;
  chapter: ChapterNum;
  from: string; // first section
  to: string;   // last section (inclusive)
}

export const STATIONS: Station[] = [
  { id: 'namaa', label: 'نماء', caption: 'أرقام لا تتطابق بين المتجر والمستودع', icon: 'Store', chapter: 1, from: '1.1', to: '1.34' },
  { id: 'rifd', label: 'رِفد قبل التكامل', caption: 'صوامع وظيفية ومخزون يُدار يدويًا', icon: 'Factory', chapter: 2, from: '2.1', to: '2.9' },
  { id: 'mrp', label: 'MRP', caption: 'كم نحتاج من كل مادة، ومتى؟', icon: 'Boxes', chapter: 2, from: '2.10', to: '2.18' },
  { id: 'mrp2', label: 'MRP II', caption: 'هل تكفي الآلات والعمال؟ وكم سيكلّف؟', icon: 'Gauge', chapter: 2, from: '2.19', to: '2.20' },
  { id: 'erp', label: 'ERP', caption: 'حدث واحد يعبر كل الأقسام', icon: 'Network', chapter: 2, from: '2.21', to: '2.22' },
  { id: 'erp2', label: 'ERP II', caption: 'الموردون والعميل والنقل في الشبكة نفسها', icon: 'Globe', chapter: 2, from: '2.23', to: '2.25' },
  { id: 'project', label: 'مشروع التطبيق', caption: 'من قرار الشراء إلى اختيار المورد', icon: 'ClipboardList', chapter: 3, from: '3.1', to: '3.24' },
  { id: 'stable', label: 'الاستقرار (90 يومًا)', caption: 'التشغيل الفعلي وما بعده', icon: 'ShieldCheck', chapter: 3, from: '3.25', to: '3.44' },
  { id: 'committee', label: 'لجنة الاختيار', caption: 'البرنامج والمورد، والخطوات العشر، والعقد', icon: 'FileSignature', chapter: 4, from: '4.1', to: '4.12' },
  { id: 'market', label: 'السوق والموردون', caption: 'الفئات والحصص والعولمة والامتثال', icon: 'Building2', chapter: 4, from: '4.13', to: '4.32' },
  { id: 'architecture', label: 'مخطط النظام', caption: 'الطبقات الثلاث وأنواع البنى', icon: 'Layers', chapter: 5, from: '5.1', to: '5.20' },
  { id: 'integration', label: 'التكامل والشبكة', caption: 'المتجر والوسيط وشركة الشحن', icon: 'Plug', chapter: 5, from: '5.21', to: '5.31' },
  { id: 'season', label: 'موسم الحقائب', caption: 'الكفاءة والاستجابة والمحركات الستة', icon: 'Truck', chapter: 6, from: '6.1', to: '6.8' },
  { id: 'erp-scm', label: 'ERP و SCM', caption: 'المعاملات والقرار، والقياس', icon: 'GitMerge', chapter: 6, from: '6.9', to: '6.13' },
];

export const PHASES = [
  { n: 1 as const, title: 'المرحلة الأولى: نماء ومصنع رِفد' },
  { n: 2 as const, title: 'المرحلة الثانية: حقائب رِفد' },
];

const key = (num: string) => num.split('.').map(Number);
const cmp = (a: string, b: string) => { const [a1, a2] = key(a); const [b1, b2] = key(b); return a1 - b1 || a2 - b2; };

/** Section numbers of a station, picked from the full list of section numbers. */
export const stationSections = (s: Station, all: string[]) => all.filter((n) => cmp(n, s.from) >= 0 && cmp(n, s.to) <= 0);
