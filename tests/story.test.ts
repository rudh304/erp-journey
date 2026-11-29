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
    expect(items.filter((x) => x.kind === 'think')).toHaveLength(56); // 55 boxes + one follow-up split out (2.13)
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

describe('the course guide author is not a story character', () => {
  it('«منى بنت ماجد» appears only as «د. منى بنت ماجد اليامي» (footer attribution)', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const roots = ['site-kit/content', 'src'];
    const files = roots.flatMap((r) => (fs.readdirSync(r, { recursive: true }) as string[]).map((f) => path.join(r, f)))
      .filter((f) => /\.(md|ts|tsx|astro|json)$/.test(f));
    const offenders: string[] = [];
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8').replace(/د\. منى بنت ماجد اليامي/g, '');
      if (text.includes('منى بنت ماجد')) offenders.push(f);
    }
    expect(offenders).toEqual([]);
  });
});

describe('self-test question/answer splitting', () => {
  const T = async () => {
    const { getSelfTest, moveQuestionTail, followUps } = await import('../src/lib/selftest');
    const { inlineText, parseInline } = await import('../src/lib/parser/inline');
    const items = getSelfTest();
    const byId = (id: string) => items.find((x) => x.id === id)!;
    const q = (id: string) => inlineText(byId(id).q.flat());
    const a = (id: string) => inlineText(byId(id).a.flat());
    return { items, byId, q, a, moveQuestionTail, followUps, inlineText, parseInline };
  };

  it('rule: a «…؟» at the start of the answer completes a question that had no closing mark', async () => {
    const { moveQuestionTail, inlineText, parseInline } = await T();
    const [q, a] = moveQuestionTail(parseInline('عدّل إجراءاته **دون تطوير خاص**'), parseInline(' أي استراتيجية؟ **Vanilla**.'));
    expect(inlineText(q)).toBe('عدّل إجراءاته دون تطوير خاص. أي استراتيجية؟');
    expect(inlineText(a)).toBe('Vanilla.');
  });

  it('rule: «…؟ ←» inside an answer is a second question', async () => {
    const { followUps, inlineText, parseInline } = await T();
    const r = followUps([parseInline('الجواب الأول.'), parseInline('وما الذي يحققه أساسًا؟ ← **تحديد الكمية**.')]);
    expect(r.a.map(inlineText)).toEqual(['الجواب الأول.']);
    expect(r.more.map(([x, y]) => [inlineText(x), inlineText(y)])).toEqual([['وما الذي يحققه أساسًا؟', 'تحديد الكمية.']]);
  });

  it('3.9: the strategy question ends with «أي استراتيجية؟» and the answer is «Vanilla»', async () => {
    const { q, a } = await T();
    expect(q('31_ch3b-b6-q1')).toBe('المصنع استخدم دورة الموافقات الموجودة في النظام وعدّل إجراءاته الداخلية لتناسبها دون تطوير برمجي خاص. أي استراتيجية؟');
    expect(a('31_ch3b-b6-q1')).toBe('Vanilla.');
  });

  it('2.13: the merged card is two questions', async () => {
    const { q, a } = await T();
    expect(q('21_ch2b-b13')).toBe('كيف يساعد MRP على تقديم وعد تسليم واقعي؟');
    expect(a('21_ch2b-b13')).not.toContain('←');
    expect(q('21_ch2b-b13-f1')).toBe('ما الذي يحققه نظام MRP أساسًا؟');
    expect(a('21_ch2b-b13-f1')).toMatch(/^تحديد الكمية المطلوبة/);
  });

  it('2.2, 3.10 and 2.25 make sense outside their chapter', async () => {
    const { q } = await T();
    expect(q('20_ch2a-b7-q1')).toBe('ما المشكلة الحقيقية في تعدد الأنظمة غير المتجانسة؟');
    expect(q('31_ch3b-b8')).toBe('لماذا نختار استراتيجية منتصف الطريق؟');
    expect(q('24_ch2e-b1')).toContain('مصنع رِفد');
  });

  it('no answer still hides a question, and every context override targets an existing question', async () => {
    const { items, inlineText } = await T();
    const { SELFTEST_CONTEXT } = await import('../src/data/selftest-context');
    for (const x of items) expect(inlineText(x.a.flat()), x.id).not.toMatch(/؟\s*←/);
    for (const x of items) expect(inlineText(x.q.flat()).trim(), x.id).toMatch(/[؟.]$/);
    const ids = new Set(items.map((x) => x.id));
    for (const k of Object.keys(SELFTEST_CONTEXT)) expect(ids.has(k), k).toBe(true);
  });
});

describe('glossary splits and additions', () => {
  it('every Arabic name and definition is verbatim from its section', async () => {
    const { SPLITS, ADDITIONS } = await import('../src/data/glossary-extra');
    for (const t of [...Object.values(SPLITS).flat(), ...ADDITIONS]) {
      const hay = sections.get(t.section);
      expect(hay, `${t.en}: section ${t.section}`).toBeDefined();
      expect(hay, `${t.en} (ar) in §${t.section}`).toContain(norm(t.ar));
      expect(hay, `${t.en} (def) in §${t.section}`).toContain(norm(t.def));
    }
  });

  it('splits replace their combined row in the flashcards; the glossary keeps every review row', async () => {
    const { getGlossary, getDeck } = await import('../src/lib/glossary');
    const { SPLITS, ADDITIONS } = await import('../src/data/glossary-extra');
    const all = getGlossary();
    const deck = getDeck();
    const ens = new Set(all.map((e) => e.en));
    for (const combined of Object.keys(SPLITS)) {
      expect(ens.has(combined), combined).toBe(true);
      expect(deck.some((e) => e.en === combined), combined).toBe(false);
      for (const p of SPLITS[combined]) expect(deck.some((e) => e.en === p.en), p.en).toBe(true);
    }
    for (const t of ADDITIONS) expect(deck.some((e) => e.en === t.en), t.en).toBe(true);
    expect(new Set(deck.map((e) => e.en)).size).toBe(deck.length); // no duplicate cards
    expect(all.filter((e) => !e.group && !e.extra)).toHaveLength(81); // table «ب» intact
  });
});
