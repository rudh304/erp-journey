export type BoxType =
  | 'story' | 'term' | 'exam' | 'compare' | 'think'
  | 'example' | 'analogy' | 'extra' | 'link' | 'summary' | 'trap';

export const BOX_TYPES: BoxType[] = [
  'story', 'term', 'exam', 'compare', 'think',
  'example', 'analogy', 'extra', 'link', 'summary', 'trap',
];

/** Inline content. `ltr` marks a run of Latin letters/digits that must be direction-isolated. */
export type Inline =
  | { t: 'text'; v: string }
  | { t: 'ltr'; v: string; calc?: boolean }
  | { t: 'term'; v: string }
  | { t: 'bold'; c: Inline[] };

/** `id`: a question line that starts with its own identifier («c4-6-mcq-1. …» in 96_exam_4_6.md). */
export interface ListItem { text: Inline[]; sub: Inline[][]; id?: string }

/** A line inside a story box: narration, or a quoted line attributed to a character. */
export interface StoryLine { speaker?: string; narration: Inline[]; quote?: Inline[]; after?: Inline[] }

export type Block =
  | { k: 'h'; level: 1 | 2 | 3; id: string; num?: string; text: Inline[]; raw: string }
  | { k: 'p'; text: Inline[]; raw: string; story?: StoryLine }
  | { k: 'ul'; items: ListItem[] }
  | { k: 'ol'; items: ListItem[]; start: number }
  | { k: 'table'; weights?: number[]; head: Inline[][]; rows: Inline[][][] }
  | { k: 'img'; src: string; name: string; width: number }
  | { k: 'box'; id: string; type: BoxType; title?: Inline[]; body: Block[]; answer?: Block[] };

export interface Section {
  /** e.g. "1.15" — undefined for un-numbered sections (intro / review / exam). */
  num?: string;
  id: string;
  title: Inline[];
  titleRaw: string;
  blocks: Block[];
  file: string;
}

export interface Doc {
  file: string;
  title?: Inline[];
  titleRaw?: string;
  /** Blocks before the first `##`. */
  lead: Block[];
  sections: Section[];
}
