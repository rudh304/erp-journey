/**
 * Merging the two «ب» glossary tables (90_review.md for chapters 1–3, 92_review_4_6.md for 4–6).
 * A term found in both keeps ONE definition and lists every chapter it appears in. By default the
 * earlier definition stays; PREFER_LATER names the terms whose chapter 4–6 definition is kept,
 * because those chapters teach the term in depth. NOT_DUPLICATES are distinct terms that only
 * share a key word. tests/story.test.ts checks that no duplicate is left.
 */
export const PREFER_LATER = [
  'TCO',            // 4.3: «على الفترة نفسها» — computed in detail in chapter 4
  'Best Practices', // 4.11 is a whole section on them
  'SCM',            // chapter 6 is about SCM
  'Value Chain',    // 6.3: Porter's model
];
/** 92 «API» vs 90 «Interfaces / API» (interfaces in general; API is one way to build them). */
export const NOT_DUPLICATES = ['API'];
