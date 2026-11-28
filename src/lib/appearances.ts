/**
 * Where each character appears: sections whose text names them (story scenes, dialogue, case
 * studies) and the decision points they speak in. Used by the team chart on /story.
 */
import { allSections } from './content';
import { blocksText } from './stats';
import { inlineText } from './parser/inline';
import { CHARACTERS } from '../data/characters';
import { DECISIONS } from '../data/decisions';

export interface Appearance { num: string; id: string; chapter: number; title: string }

// a name may carry a one-letter Arabic prefix: "وفهد", "لـسامي", "بنورة"
const nameRe = (name: string) =>
  new RegExp(`(^|[^\\p{L}]|[وفبلك]ـ?)${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}])`, 'u');

const SEARCH: Record<string, string[]> = { afaq: ['آفاق'] };

export function appearances(): Map<string, { sections: Appearance[]; decisions: { id: string; title: string; chapter: number; after: string }[] }> {
  const secs = allSections().filter((s) => s.num);
  const out = new Map<string, { sections: Appearance[]; decisions: { id: string; title: string; chapter: number; after: string }[] }>();
  for (const c of CHARACTERS) {
    if (c.id === 'you') { out.set(c.id, { sections: [], decisions: [] }); continue; }
    const res = (SEARCH[c.id] ?? [c.name]).map(nameRe);
    const sections = secs
      .filter((s) => res.some((re) => re.test(blocksText(s.blocks))))
      .map((s) => ({ num: s.num!, id: s.id, chapter: s.chapter, title: inlineText(s.title) }));
    const decisions = DECISIONS
      .filter((d) => d.scene.some((x) => x.who === c.id) || d.options.some((o) => o.reaction.who === c.id))
      .map((d) => ({ id: d.id, title: d.title, chapter: d.chapter, after: d.after }));
    out.set(c.id, { sections, decisions });
  }
  return out;
}
