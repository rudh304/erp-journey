import { describe, expect, it } from 'vitest';
import { DECISIONS } from '../src/data/decisions';
import { CHARACTERS } from '../src/data/characters';
import { BRANCHES } from '../src/data/mindmap';
import { MISSIONS } from '../src/data/missions';
import { allSections } from '../src/lib/content';
import { blocksText } from '../src/lib/stats';

const norm = (s: string) => s.replace(/\s+/g, '');
const sections = new Map(allSections().map((s) => [s.num!, norm(blocksText(s.blocks))]));

describe('decision points', () => {
  it('2–3 per chapter, anchored to existing sections', () => {
    for (const ch of [1, 2, 3]) {
      const n = DECISIONS.filter((d) => d.chapter === ch).length;
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(3);
    }
    for (const d of DECISIONS) expect(sections.has(d.after), d.id).toBe(true);
  });

  it('every concept quote is verbatim from its section', () => {
    for (const d of DECISIONS) {
      for (const c of [d.concept, d.concept.more].filter(Boolean) as { quote: string; section: string }[]) {
        expect(sections.get(c.section), `${d.id} §${c.section}`).toContain(norm(c.quote));
      }
    }
  });

  it('every speaker is a known character, and each decision has one best option', () => {
    const ids = new Set(CHARACTERS.map((c) => c.id));
    for (const d of DECISIONS) {
      d.scene.forEach((s) => expect(ids.has(s.who), `${d.id}: ${s.who}`).toBe(true));
      d.options.forEach((o) => expect(ids.has(o.reaction.who), `${d.id}/${o.id}: ${o.reaction.who}`).toBe(true));
      expect(d.options.filter((o) => o.verdict === 'best')).toHaveLength(1);
    }
  });
});

describe('links into the content', () => {
  it('mind-map and mission references point to existing sections', () => {
    for (const b of BRANCHES) for (const it of b.items) for (const r of it.refs) expect(sections.has(r), `${b.id}: ${r}`).toBe(true);
    for (const m of MISSIONS) for (const r of m.learn) expect(sections.has(r), `${m.code}: ${r}`).toBe(true);
  });
});

describe('story timeline', () => {
  it('eight stations that cover every chapter section exactly once, in order', async () => {
    const { STATIONS, stationSections } = await import('../src/data/timeline');
    const nums = allSections().map((s) => s.num!).filter(Boolean);
    expect(STATIONS).toHaveLength(8);
    expect(STATIONS.flatMap((s) => stationSections(s, nums))).toEqual(nums);
  });
});

describe('section icons', () => {
  it('every section has exactly one icon entry', async () => {
    const { SECTION_ICONS } = await import('../src/data/section-icons');
    const nums = allSections().map((s) => s.num!).filter(Boolean);
    expect(Object.keys(SECTION_ICONS).sort()).toEqual([...nums].sort());
  });
});

describe('story scene kickers', () => {
  it('every [story] box in the content has its own literary kicker, and none is left over', async () => {
    const { loadDocs } = await import('../src/lib/content');
    const { SCENE_LABELS } = await import('../src/data/scene-labels');
    const ids: string[] = [];
    for (const d of loadDocs()) {
      for (const b of [...d.lead, ...d.sections.flatMap((s) => s.blocks)]) if (b.k === 'box' && b.type === 'story') ids.push(b.id);
    }
    expect(ids.length).toBe(19);
    expect(Object.keys(SCENE_LABELS).sort()).toEqual([...ids].sort());
    expect(new Set(Object.values(SCENE_LABELS)).size).toBe(ids.length); // each phrasing is unique
  });
});

describe('review and self-test', () => {
  it('the review thread links only to existing sections', async () => {
    const { THREAD_REFS } = await import('../src/data/review');
    expect(THREAD_REFS).toHaveLength(7);
    for (const refs of THREAD_REFS) for (const r of refs) expect(sections.has(r), r).toBe(true);
  });

  it('the self-test bank holds every chapter question, each with a question and an answer', async () => {
    const { getSelfTest } = await import('../src/lib/selftest');
    const { inlineText } = await import('../src/lib/parser/inline');
    const items = getSelfTest();
    expect(items.filter((x) => x.kind === 'think')).toHaveLength(55);
    expect(items.filter((x) => x.kind === 'quick')).toHaveLength(33);
    expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
    for (const x of items) {
      expect(inlineText(x.q.flat()).trim(), x.id).not.toBe('');
      expect(inlineText(x.a.flat()).trim(), x.id).not.toBe('');
      expect(inlineText(x.a[0]), x.id).not.toMatch(/^\s*الجواب:/);
      expect(inlineText(x.q[0]), x.id).not.toMatch(/^\s*سؤال:/);
    }
  });
});
