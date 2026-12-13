/**
 * A literary kicker for each story scene (`[story]` box), chosen for where it happens in the
 * journey. Shown in place of the generic «مشهد من الشركة»; the box's own title (course
 * content) is unchanged. Keyed by box id: <file stem>-b<n>. tests/story.test.ts checks coverage.
 */
export const SCENE_LABELS: Record<string, string> = {
  '10_ch1a-b1': 'على عتبة اليوم الأول',
  '11_ch1b-b4': 'في أروقة نماء',
  '20_ch2a-b1': 'ملفٌّ جديد يُفتح',
  '20_ch2a-b13': 'في قلب المصنع',
  '30_ch3a-b1': 'في قاعة الاجتماعات',
  '30_ch3a-b10': 'بين الورق والنظام',
  '33_ch3d-b9': 'قُبيل ساعة الإطلاق',
  '35_ch3f-b7': 'تشغيلٌ لا يعني نجاحًا',
  '35_ch3f-b17': 'مسكُ الختام',
  /* المرحلة الثانية: حقائب رِفد */
  '40_ch4a-b1': 'المرحلةُ الثانية تبدأ',
  '40_ch4a-b15': 'فاتورةٌ لم يطلبها أحد',
  '42_ch4c-b9': 'صلاحيتان في يدٍ واحدة',
  '42_ch4c-b12': 'توصيةُ اللجنة',
  '50_ch5a-b1': 'أين ذهب طلبي؟',
  '51_ch5b-b5': 'جهازٌ واحد أم طبقات؟',
  '52_ch5c-b8': 'اليومُ الأول لمركز التوزيع',
  '60_ch6a-b1': 'حقيبةٌ زرقاء للغد',
  '60_ch6a-b12': 'شحنةٌ أم شحنات؟',
  '61_ch6b-b17': 'حصادُ الموسم',
};
