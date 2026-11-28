import { describe, expect, it } from 'vitest';
import { NOUNS, formatCount } from '../src/lib/arabic';
import { num } from '../src/lib/format';

describe('formatCount: Arabic number–noun agreement', () => {
  it('matches the examples from the review', () => {
    expect(formatCount(15, NOUNS.desk)).toBe('15 مكتبًا');
    expect(formatCount(810, NOUNS.riyal, num)).toBe('810 ريالات');
    expect(formatCount(4645, NOUNS.riyal, num)).toBe('4,645 ريالًا');
    expect(formatCount(5455, NOUNS.riyal, num)).toBe('5,455 ريالًا');
  });

  it('1, 2, 3–10, 11–99, hundreds and fractions', () => {
    expect(formatCount(1, NOUNS.desk)).toBe('مكتب واحد');
    expect(formatCount(2, NOUNS.hour)).toBe('ساعتان');
    expect(formatCount(3, NOUNS.desk)).toBe('3 مكاتب');
    expect(formatCount(10, NOUNS.day)).toBe('10 أيام');
    expect(formatCount(11, NOUNS.section)).toBe('11 قسمًا');
    expect(formatCount(44, NOUNS.section)).toBe('44 قسمًا');
    expect(formatCount(103, NOUNS.section)).toBe('103 أقسام');
    expect(formatCount(200, NOUNS.unit)).toBe('200 وحدة');
    expect(formatCount(1000, NOUNS.riyal, num)).toBe('1,000 ريال');
    expect(formatCount(4.5, NOUNS.hour)).toBe('4.5 ساعة');
    expect(formatCount(0, NOUNS.desk)).toBe('0 مكتب');
  });

  it('never changes the number itself', () => {
    for (const n of [12, 22.5, 1350, 1410]) expect(formatCount(n, NOUNS.riyal, num)).toContain(num(n));
  });
});
