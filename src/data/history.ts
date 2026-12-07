/**
 * Historical timeline of chapters 4–6: dates as the slides give them («وفق الشريحة»). Each event
 * carries a verbatim quote from its section (checked by tests/story.test.ts). Shown on /story and
 * after section 4.23 («تطور أنظمة ERP عبر الزمن»).
 */
export interface HistoryEvent { year: string; title: string; icon: string; section: string; quote: string }

export const HISTORY: HistoryEvent[] = [
  { year: '1972', title: 'تأسيس SAP في ألمانيا', icon: 'Factory', section: '4.19', quote: 'تأسست في ألمانيا سنة 1972' },
  { year: '1975', title: 'تأسيس Microsoft في الولايات المتحدة', icon: 'AppWindow', section: '4.20', quote: 'تأسست في الولايات المتحدة سنة 1975' },
  { year: '1977', title: 'تأسيس Oracle في الولايات المتحدة', icon: 'Database', section: '4.18', quote: 'تأسست في الولايات المتحدة سنة 1977' },
  { year: '1996', title: 'قانون HIPAA', icon: 'HeartPulse', section: '4.28', quote: 'صدر في الولايات المتحدة عام 1996' },
  { year: '1997–2007', title: 'عولمة خدمات تقنية المعلومات', icon: 'Globe', section: '4.25', quote: 'شهد قطاع تكنولوجيا المعلومات بين عامي 1997 و2007 عولمة هائلة لخدماته' },
  { year: '2002', title: 'قانون SOX', icon: 'Landmark', section: '4.28', quote: 'قانون اتحادي أمريكي صدر عام 2002' },
  { year: '2004', title: 'تأسيس مجلس CSCMP', icon: 'Users', section: '6.2', quote: 'وهو جمعية مهنية تأسست عام 2004' },
  { year: '2005', title: 'تأسيس Odoo في بلجيكا', icon: 'CodeXml', section: '4.21', quote: 'تأسست في بلجيكا سنة 2005' },
];

/** Where the timeline is inserted inside a chapter. */
export const HISTORY_AFTER = '4.23';
