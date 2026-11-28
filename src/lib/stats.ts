import { inlineText } from './parser/inline';
import type { Block } from './parser/types';

/** All visible text of blocks (used for reading-time estimates and coverage). */
export function blocksText(blocks: Block[]): string {
  return blocks
    .map((b): string => {
      switch (b.k) {
        case 'h': case 'p': return inlineText(b.text);
        case 'ul': case 'ol': return b.items.map((i) => [inlineText(i.text), ...i.sub.map(inlineText)].join(' ')).join(' ');
        case 'table': return [...b.head, ...b.rows.flat()].map(inlineText).join(' ');
        case 'box': return [b.title ? inlineText(b.title) : '', blocksText(b.body), b.answer ? blocksText(b.answer) : ''].join(' ');
        default: return '';
      }
    })
    .join(' ');
}

/** Study-reading estimate: ~110 words per minute for dense Arabic course text. */
export function minutesFor(blocks: Block[]): number {
  const words = blocksText(blocks).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 110));
}
