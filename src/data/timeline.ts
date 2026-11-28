/**
 * Story timeline: the eight stations of the journey (from PROMPT.md). Each station covers a
 * contiguous range of sections, so its colour follows the learner's finished sections.
 * The one-line captions are story framing (shown with the «من وحي الحكاية» badge).
 */
export interface Station {
  id: string;
  label: string;
  caption: string;
  icon: string;
  chapter: 1 | 2 | 3;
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
];

const key = (num: string) => num.split('.').map(Number);
const cmp = (a: string, b: string) => { const [a1, a2] = key(a); const [b1, b2] = key(b); return a1 - b1 || a2 - b2; };

/** Section numbers of a station, picked from the full list of section numbers. */
export const stationSections = (s: Station, all: string[]) => all.filter((n) => cmp(n, s.from) >= 0 && cmp(n, s.to) <= 0);
