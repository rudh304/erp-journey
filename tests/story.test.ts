import { describe, expect, it } from 'vitest';
import { DECISIONS } from '../src/data/decisions';
import { CHARACTERS } from '../src/data/characters';
import { BRANCHES, BRANCHES_4_6 } from '../src/data/mindmap';
import { MISSIONS } from '../src/data/missions';
import { allSections } from '../src/lib/content';
import { blocksText } from '../src/lib/stats';

const norm = (s: string) => s.replace(/\s+/g, '');
const sections = new Map(allSections().map((s) => [s.num!, norm(blocksText(s.blocks))]));

describe('decision points', () => {
  it('2–3 per chapter, anchored to existing sections', () => {
    for (const ch of [1, 2, 3, 4, 5, 6]) {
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
    for (const b of [...BRANCHES, ...BRANCHES_4_6]) for (const it of b.items) for (const r of it.refs) expect(sections.has(r), `${b.id}: ${r}`).toBe(true);
    expect(BRANCHES_4_6.map((b) => b.items.length)).toEqual([8, 8, 8]);
    for (const m of MISSIONS) for (const r of m.learn) expect(sections.has(r), `${m.code}: ${r}`).toBe(true);
  });
});

describe('story timeline', () => {
  it('fourteen stations (8 + 6) that cover every chapter section exactly once, in order', async () => {
    const { STATIONS, stationSections } = await import('../src/data/timeline');
    const nums = allSections().map((s) => s.num!).filter(Boolean);
    expect(STATIONS).toHaveLength(14);
    expect(STATIONS.flatMap((s) => stationSections(s, nums))).toEqual(nums);
  });
});

describe('history timeline', () => {
  it('every event quotes its section verbatim, in date order', async () => {
    const { HISTORY, HISTORY_AFTER } = await import('../src/data/history');
    expect(sections.has(HISTORY_AFTER)).toBe(true);
    for (const e of HISTORY) expect(sections.get(e.section), `${e.year} §${e.section}`).toContain(norm(e.quote));
    const years = HISTORY.map((e) => Number(e.year.slice(0, 4)));
    expect([...years].sort((a, b) => a - b)).toEqual(years);
    expect(HISTORY.map((e) => e.year)).toEqual(['1972', '1975', '1977', '1996', '1997–2007', '2002', '2004', '2005']);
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
    expect(ids.length).toBe(40);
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
    expect(items.filter((x) => x.kind === 'think')).toHaveLength(64); // 63 boxes, plus one follow-up split out (2.13)
    expect(items.filter((x) => x.kind === 'quick')).toHaveLength(42); // includes «سؤال: … ←» lines in «انتبهي» boxes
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
    expect(q('31_ch3b-b6-q0')).toBe('المصنع استخدم دورة الموافقات الموجودة في النظام وعدّل إجراءاته الداخلية لتناسبها دون تطوير برمجي خاص. أي استراتيجية؟');
    expect(a('31_ch3b-b6-q0')).toBe('Vanilla.');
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
    expect(all.filter((e) => e.from === '90')).toHaveLength(81); // table «ب» of 90_review.md intact
    expect(all.filter((e) => e.from === '92')).toHaveLength(73 - 7); // table «ب» of 92_review_4_6.md (73 rows) minus its 7 merged twins
  });

  it('the merged glossary has no duplicate term, and every entry lists the chapters it appears in', async () => {
    const { getGlossary, getMergedAway, keysOf } = await import('../src/lib/glossary');
    const { NOT_DUPLICATES } = await import('../src/data/glossary-dedupe');
    const all = getGlossary().filter((e) => !e.group);
    const seen = new Map<string, string>();
    for (const e of all) {
      if (NOT_DUPLICATES.includes(e.en)) continue;
      for (const k of keysOf(e.en)) {
        expect(seen.get(k), `«${k}» in ${e.en} and ${seen.get(k)}`).toBeUndefined();
        seen.set(k, e.en);
      }
    }
    expect(getMergedAway().map((m) => m.en).sort()).toEqual(['Best Practices', 'Business Rules', 'Configuration', 'Legacy Systems', 'SCM', 'TCO', 'Value Chain']);
    const tco = all.find((e) => e.en === 'TCO')!;
    expect(tco.chapters).toEqual(expect.arrayContaining([3, 4]));
    expect(tco.def).toContain('خلال فترة محددة');
    for (const e of all) expect(e.chapters.length, e.en).toBeGreaterThan(0);
    expect(all.filter((e) => e.illustrative).map((e) => e.en)).toEqual(['Market Share', 'White-collar crime']);
  });

  it('comparisons: 20 for chapters 1–3 and 27 for chapters 4–6 (as in 92_review_4_6.md)', async () => {
    const { getComparisons } = await import('../src/lib/glossary');
    const c = getComparisons();
    expect(c.filter((x) => x.set === 1)).toHaveLength(20);
    expect(c.filter((x) => x.set === 2)).toHaveLength(27);
  });
});
