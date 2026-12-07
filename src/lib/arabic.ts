/** Normalise Arabic/English text for search: diacritics, tatweel, alef/yaa/taa-marbuta variants, case. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Noun forms for Arabic number agreement. `one`/`two` are complete phrases ("مكتب واحد", "مكتبان");
 * `few` is the plural (3–10), `many` the accusative singular (11–99), `base` the plain singular
 * (hundreds, thousands, fractions).
 */
export interface CountForms { one: string; two: string; few: string; many: string; base: string }

export const NOUNS = {
  desk:     { one: 'مكتب واحد', two: 'مكتبان', few: 'مكاتب', many: 'مكتبًا', base: 'مكتب' },
  riyal:    { one: 'ريال واحد', two: 'ريالان', few: 'ريالات', many: 'ريالًا', base: 'ريال' },
  hour:     { one: 'ساعة واحدة', two: 'ساعتان', few: 'ساعات', many: 'ساعة', base: 'ساعة' },
  unit:     { one: 'وحدة واحدة', two: 'وحدتان', few: 'وحدات', many: 'وحدة', base: 'وحدة' },
  section:  { one: 'قسم واحد', two: 'قسمان', few: 'أقسام', many: 'قسمًا', base: 'قسم' },
  day:      { one: 'يوم واحد', two: 'يومان', few: 'أيام', many: 'يومًا', base: 'يوم' },
  minute:   { one: 'دقيقة واحدة', two: 'دقيقتان', few: 'دقائق', many: 'دقيقة', base: 'دقيقة' },
  question: { one: 'سؤال واحد', two: 'سؤالان', few: 'أسئلة', many: 'سؤالًا', base: 'سؤال' },
  card:     { one: 'بطاقة واحدة', two: 'بطاقتان', few: 'بطاقات', many: 'بطاقة', base: 'بطاقة' },
  decision: { one: 'قرار واحد', two: 'قراران', few: 'قرارات', many: 'قرارًا', base: 'قرار' },
  term:     { one: 'مصطلح واحد', two: 'مصطلحان', few: 'مصطلحات', many: 'مصطلحًا', base: 'مصطلح' },
  pair:     { one: 'زوج واحد', two: 'زوجان', few: 'أزواج', many: 'زوجًا', base: 'زوج' },
  point:    { one: 'نقطة واحدة', two: 'نقطتان', few: 'نقاط', many: 'نقطة', base: 'نقطة' },
  order:    { one: 'طلب واحد', two: 'طلبان', few: 'طلبات', many: 'طلبًا', base: 'طلب' },
  shipment: { one: 'شحنة واحدة', two: 'شحنتان', few: 'شحنات', many: 'شحنة', base: 'شحنة' },
} satisfies Record<string, CountForms>;

/**
 * Which form agrees with `n`, decided by its last two digits. `withNumber` is false for 1 and 2,
 * whose forms already say the number ("مكتبان"), so callers print the phrase alone.
 */
export function countForm(n: number, f: CountForms): { noun: string; withNumber: boolean } {
  if (!Number.isInteger(n)) return { noun: f.base, withNumber: true };
  const a = Math.abs(n);
  const r = a % 100;
  if (a === 1) return { noun: f.one, withNumber: false };
  if (a === 2) return { noun: f.two, withNumber: false };
  if (r >= 3 && r <= 10) return { noun: f.few, withNumber: true };
  if (r >= 11 && r <= 99) return { noun: f.many, withNumber: true };
  return { noun: f.base, withNumber: true }; // 0, 100, 101, 102, 200, 1000…
}

/** "15 مكتبًا", "3 مكاتب", "810 ريالات", "4,645 ريالًا", "مكتبان". The number itself is unchanged. */
export function formatCount(n: number, forms: CountForms, fmt: (n: number) => string = String): string {
  const { noun, withNumber } = countForm(n, forms);
  return withNumber ? `${fmt(n)} ${noun}` : noun;
}

/** «الفصل الأول» … «الفصل السادس», by chapter number. */
export const CHAPTER_NAME: Record<number, string> = {
  1: 'الفصل الأول', 2: 'الفصل الثاني', 3: 'الفصل الثالث', 4: 'الفصل الرابع', 5: 'الفصل الخامس', 6: 'الفصل السادس',
};
