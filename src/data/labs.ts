/**
 * The labs, in course order. Phase one (chapters 2–3): the six original labs. Phase two (chapters 4–6):
 * ten challenge labs on the shared framework (src/lib/labs/tasks.ts, components/islands/labs/kit.tsx),
 * each with an estimated time and a level.
 */
export interface Lab { slug: string; title: string; icon: string; section: string; desc: string; phase: 1 | 2; minutes?: number; level?: 'تمهيدي' | 'متوسط' | 'متقدم' }

export const LABS: Lab[] = [
  { slug: 'mrp', phase: 1, title: 'مختبر MRP', icon: 'Boxes', section: '2.18', desc: 'غيّر كميات الأسبوعين والأرصدة، وشاهد صافي الاحتياج لكل مستوى والأوامر المخططة وشجرة BOM التي تتلوّن عند العجز.' },
  { slug: 'mrp2', phase: 1, title: 'مختبر MRP II', icon: 'Gauge', section: '2.20', desc: 'افحص طاقة الآلات والعمال، وجرّب البدائل الأربعة (What-if)، واحسب تكلفة المواد والعمل الإضافي والتمويل.' },
  { slug: 'erp-event', phase: 1, title: 'حدث واحد في ERP', icon: 'Zap', section: '2.25', desc: 'اعتمد أمر البيع SO-2026-025 وشاهد الأقسام تضيء واحدًا تلو الآخر، ثم قارن بالحدث نفسه في بيئة الصوامع.' },
  { slug: 'erp2', phase: 1, title: 'محاكي ERP II', icon: 'Globe', section: '2.25', desc: 'بوابة المورد وتأخر أجسام الأدراج، وبوابة العميل بحالاتها السبع، وشركة النقل، وCRM.' },
  { slug: 'transition', phase: 1, title: 'مُطابِق طرق الانتقال', icon: 'Route', section: '3.18', desc: 'أجب عن أسئلة قصيرة عن مؤسستك واحصل على طريقة الانتقال المقترحة مع التبرير من المحتوى.' },
  { slug: 'triangle', phase: 1, title: 'مثلث إدارة المشروع', icon: 'Triangle', section: '3.32', desc: 'حرّك النطاق أو الوقت أو الموارد، وشاهد الأثر على الضلعين الآخرين مع رسالة من مدير المشروع.' },

  { slug: 'selection', phase: 2, minutes: 20, level: 'متوسط', title: 'لجنة الاختيار', icon: 'FileSignature', section: '4.3', desc: 'رتّب الخطوات العشر، وصنّف المتطلبات، واحسب TCO لثلاثة عروض على الفترة نفسها، واكتشف الوعد الشفهي في مسودة العقد.' },
  { slug: 'change', phase: 2, minutes: 10, level: 'تمهيدي', title: 'طلب تغيير على العقد', icon: 'Gavel', section: '4.5', desc: 'هل التغيير مقبول أم إعادة تفاوض على السعر؟ ومن يملك سلطة الاعتماد؟ ثم رتّب خطوات إدارة التغيير الأربع.' },
  { slug: 'outsourcing', phase: 2, minutes: 12, level: 'تمهيدي', title: 'قرار الاستعانة بمصادر خارجية', icon: 'Handshake', section: '4.7', desc: 'صنّف المواقف: فائدة أم خطر، ومكتب خلفي أم أمامي، وOutsourcing أم Offshoring.' },
  { slug: 'tiers', phase: 2, minutes: 12, level: 'متوسط', title: 'اختر الفئة', icon: 'Layers', section: '4.17', desc: 'بطاقات مؤسسات تختار لها Tier I أو II أو III، مع فخ الموظفين والمستخدمين، ومهمة جانبية لقراءة الحصص السوقية.' },
  { slug: 'build-arch', phase: 2, minutes: 15, level: 'تمهيدي', title: 'ابنِ البنية', icon: 'Blocks', section: '5.9', desc: 'ضع المكوّنات في طبقاتها، ورتّب رحلة طلب الشراء وطلب الإجازة، واكتب سيناريو «إضافة مقرر».' },
  { slug: 'choose-arch', phase: 2, minutes: 10, level: 'متوسط', title: 'اختر البنية', icon: 'Layers3', section: '5.19', desc: 'أحادية أم ثنائية أم ثلاثية أم متعددة؟ وشاهد أثر زيادة الطلبات على كل نوع.' },
  { slug: 'integration', phase: 2, minutes: 15, level: 'متوسط', title: 'غرفة التكامل', icon: 'Plug', section: '5.24', desc: 'JDBC أم Middleware، والتطبيقات أم البوابة، وLAN أم WAN أم إكسترانت، ورسالة «تم بيع 100 وحدة»، وبند ترقية الشبكة.' },
  { slug: 'season', phase: 2, minutes: 15, level: 'متوسط', title: 'موسم الحقائب', icon: 'Truck', section: '6.6', desc: 'وازن بين الكفاءة والاستجابة بالمحركات الستة، ثم صنّف التدفقات والعمليات وأنشطة سلسلة القيمة.' },
  { slug: 'eai', phase: 2, minutes: 10, level: 'متقدم', title: 'مسار EAI', icon: 'GitMerge', section: '6.11', desc: 'رتّب دورة الشراء، وحدد النظام المرسل في كل خطوة، واربط كل دور بـ SCM أو ERP أو EAI.' },
  { slug: 'metrics', phase: 2, minutes: 12, level: 'متوسط', title: 'حاسبة المقاييس', icon: 'Timer', section: '6.12', desc: 'دورة النقد إلى النقد، والتعبئة الأولية، والمهلة، والأداء في الوقت المحدد، والتكلفة اللوجستية؛ مع حالات جديدة وتشخيص للأخطاء.' },
];
