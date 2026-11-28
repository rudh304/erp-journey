/**
 * A literary kicker for each story scene (`[story]` box), chosen for where it happens in the
 * journey. Shown in place of the generic «مشهد من الشركة»; the box's own title (course
 * content) is unchanged. Keyed by box id: <file stem>-b<n>. tests/story.test.ts checks coverage.
 */
export const SCENE_LABELS: Record<string, string> = {
  '10_ch1a-b1': 'على عتبة اليوم الأول',
  '11_ch1b-b5': 'في أروقة نماء',
  '20_ch2a-b1': 'ملفٌّ جديد يُفتح',
  '20_ch2a-b26': 'في قلب المصنع',
  '21_ch2b-b2': 'صوتٌ من خط الإنتاج',
  '22_ch2c-b1': 'حين تتكلم الأرقام',
  '23_ch2d-b1': 'رنينُ هاتفٍ قلق',
  '23_ch2d-b8': 'رحلةُ طلبٍ عبر الأقسام',
  '23_ch2d-b11': 'حين تتسع الدائرة',
  '30_ch3a-b1': 'في قاعة الاجتماعات',
  '30_ch3a-b9': 'حديثٌ على مهل',
  '30_ch3a-b15': 'بين الورق والنظام',
  '33_ch3d-b3': 'ثغرةٌ في الصلاحيات',
  '33_ch3d-b9': 'قُبيل ساعة الإطلاق',
  '33_ch3d-b13': 'أيامُ البدايات الأولى',
  '34_ch3e-b10': 'حين تعوز الخبرة',
  '35_ch3f-b8': 'تشغيلٌ لا يعني نجاحًا',
  '35_ch3f-b12': 'مادةٌ بثلاثة أسماء',
  '35_ch3f-b20': 'مسكُ الختام',
};
