import fs from 'node:fs';
import path from 'node:path';
import { parseDoc } from './parser/blocks';
import type { Block, Doc, Inline, Section } from './parser/types';

export const CONTENT_DIR = path.resolve(process.cwd(), 'site-kit/content');

export interface Chapter {
  n: 1 | 2 | 3;
  slug: string;
  title: Inline[];
  titleRaw: string;
  lead: Block[];
  sections: Section[];
  files: string[];
}

let cache: { docs: Doc[]; chapters: Chapter[] } | null = null;

export function listContentFiles(): string[] {
  return fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith('.md')).sort();
}

export function loadDocs(): Doc[] {
  return listContentFiles().map((f) => parseDoc(f, fs.readFileSync(path.join(CONTENT_DIR, f), 'utf8')));
}

function load() {
  if (cache) return cache;
  const docs = loadDocs();
  const chapters: Chapter[] = ([1, 2, 3] as const).map((n) => {
    const parts = docs.filter((d) => d.file.startsWith(String(n)));
    const first = parts[0];
    if (!first?.title) throw new Error(`chapter ${n}: first file has no # title`);
    return {
      n,
      slug: String(n),
      title: first.title,
      titleRaw: first.titleRaw!,
      lead: parts.flatMap((d) => d.lead),
      sections: parts.flatMap((d) => d.sections),
      files: parts.map((d) => d.file),
    };
  });
  cache = { docs, chapters };
  return cache;
}

export const getChapters = () => load().chapters;
export const getChapter = (n: number) => load().chapters.find((c) => c.n === n)!;
export const getDoc = (file: string) => load().docs.find((d) => d.file === file)!;

/** Every numbered section, in reading order, with its chapter. */
export function allSections(): (Section & { chapter: number })[] {
  return getChapters().flatMap((c) => c.sections.map((s) => ({ ...s, chapter: c.n })));
}

/** URL of a numbered section, e.g. "1.15" → "/chapter/1#s-1-15". */
export function sectionHref(num: string): string {
  return `/chapter/${num.split('.')[0]}#s-${num.replace('.', '-')}`;
}
