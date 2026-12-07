/**
 * Cast. Names, roles and companies come from 00_intro.md.
 * `worry` is a story addition (shown with the «من وحي الحكاية» badge), not course content.
 */
export interface Character {
  id: string;
  name: string;
  role: string;
  org: string;
  color: string;
  icon: string;
  worry?: string;
  where: string;
}

export const CHARACTERS: Character[] = [
  { id: 'you', name: 'رغد', role: 'المتدرّبة — محللة نظم معلومات إدارية حديثة التخرج', org: 'مكتب الاستشارات', color: '#C08A3E', icon: 'User',
    worry: 'أن تحفظ التعريفات دون أن تعرف متى تستخدمها.', where: 'في كل الفصول' },
  { id: 'reem', name: 'م. ريم', role: 'مستشارة أولى في نظم ERP ومشرفتك', org: 'مكتب الاستشارات', color: '#1F3A5F', icon: 'GraduationCap',
    worry: 'مشروع يُثبَّت تقنيًا ثم لا يستخدمه أحد.', where: 'تشرح وتسأل وتصحّح' },
  { id: 'sultan', name: 'سارة', role: 'مديرة العمليات', org: 'شركة نماء للتجزئة', color: '#7D5BA6', icon: 'Store',
    worry: 'رصيد يظهر متاحًا في المتجر ولا يجده المستودع.', where: 'الفصل الأول' },
  { id: 'khalid', name: 'منى', role: 'المديرة العامة', org: 'مصنع رِفد للأثاث المكتبي', color: '#2E6DB4', icon: 'Factory',
    worry: 'موعد تسليم العميل والتكلفة التي لا يعرفها إلا متأخرًا.', where: 'من الفصل الثاني إلى السادس' },
  { id: 'sami', name: 'سامي', role: 'المبيعات', org: 'مصنع رِفد', color: '#D35400', icon: 'Handshake',
    worry: 'أن يعد العميل بموعد ثم يكتشف أن المصنع لا يستطيع الوفاء به.', where: 'من الفصل الثاني إلى السادس' },
  { id: 'fahad', name: 'فهد', role: 'المستودع', org: 'مصنع رِفد', color: '#2E8B57', icon: 'Warehouse',
    worry: 'الحركات غير المسجلة التي تجعل الرصيد في الدفتر غير الرصيد على الرف.', where: 'من الفصل الثاني إلى السادس' },
  { id: 'noura', name: 'نورة', role: 'المشتريات', org: 'مصنع رِفد', color: '#1F8A8A', icon: 'ShoppingCart',
    worry: 'مواعيد الموردين؛ تأخر شحنة واحدة يوقف خط الإنتاج.', where: 'من الفصل الثاني إلى السادس' },
  { id: 'majed', name: 'طارق', role: 'الإنتاج', org: 'مصنع رِفد', color: '#B03A2E', icon: 'Cog',
    worry: 'ساعات الآلات؛ المواد وحدها لا تصنع مكتبًا.', where: 'من الفصل الثاني إلى السادس' },
  { id: 'layla', name: 'ليلى', role: 'المالية', org: 'مصنع رِفد', color: '#1E6B52', icon: 'Wallet',
    worry: 'قيود تصل متأخرة وتكاليف لا تظهر إلا في آخر الشهر.', where: 'من الفصل الثاني إلى السادس' },
  { id: 'abeer', name: 'عبير', role: 'الموارد البشرية', org: 'مصنع رِفد', color: '#A23B72', icon: 'Users',
    worry: 'الساعات الإضافية غير الموثقة، وقبول الموظفين للطريقة الجديدة.', where: 'من الفصل الثاني إلى السادس' },
  { id: 'yousef', name: 'يوسف', role: 'تقنية المعلومات', org: 'مصنع رِفد', color: '#4A6274', icon: 'Server',
    worry: 'تخصيص برمجي اليوم يكسر كل ترقية غدًا.', where: 'من الفصل الثاني إلى السادس' },
  { id: 'afaq', name: 'شركة آفاق للأعمال', role: 'العميل في مثال ERP (طلب SO-2026-025)', org: 'عميل مصنع رِفد', color: '#5D6D7E', icon: 'Building2',
    where: 'الفصل الثاني' },
];

export const byName = (name: string) => CHARACTERS.find((c) => c.name === name);
export const byId = (id: string) => CHARACTERS.find((c) => c.id === id)!;
