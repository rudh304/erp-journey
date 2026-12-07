/**
 * Option shuffling for multiple-choice questions. Options keep their original letter internally
 * (it is what the answer key uses); on screen they are lettered by position, so a shuffled question
 * still reads أ، ب، ج، د. scripts/verify-exam-key.ts runs these on every question to check that the
 * correct answer and each explanation always follow their option.
 */
export const DISPLAY_LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

export function shuffle<T>(a: T[], rand: () => number = Math.random): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** The letter shown for an option (by its original letter) in a given display order. */
export const shownLetter = (order: string[], letter: string) => DISPLAY_LETTERS[order.indexOf(letter)] ?? letter;

/** The original letter behind a displayed letter (inverse of shownLetter). */
export const originalLetter = (order: string[], shown: string) => order[DISPLAY_LETTERS.indexOf(shown)];
