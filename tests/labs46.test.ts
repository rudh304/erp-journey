import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allSections, getChapter } from '../src/lib/content';
import { blocksText } from '../src/lib/stats';
import { inlineText } from '../src/lib/parser/inline';
import {
  checkChoice, checkClassify, checkNumbers, checkOrder, type LabCase, type Task,
} from '../src/lib/labs/tasks';
import { DEFAULT_OFFERS, TEN_STEPS, diagnoseTco, generateOffers, quotedTotal, selectionCase, tco } from '../src/lib/labs/selection';
import { CHANGE_STEPS, DEFAULT_ORGS, changeCase, generateOrgs, outsourcingCase, tierFor, tiersCase } from '../src/lib/labs/contract';
import { LEAVE_FLOW, PO_FLOW, buildArchCase, chooseArchCase, integrationCase, loadEffect, type Arch } from '../src/lib/labs/architecture';
import { DEFAULT_LEVERS, EAI_STEPS, DEFAULT_METRICS, eaiCase, generateMetrics, metricsCase, metricsOf, seasonCase, simulate } from '../src/lib/labs/supply';

const norm = (s: string) => s.replace(/\*\*|\{\{|\}\}/g, '').replace(/\s+/g, '');
const sec = new Map(allSections().map((s) => [s.num!, norm(`${inlineText(s.title)} ${blocksText(s.blocks)}`)]));
const BUILDERS: Record<string, (seed: number) => LabCase> = {
  selection: selectionCase, change: changeCase, outsourcing: outsourcingCase, tiers: tiersCase, 'build-arch': buildArchCase,
  'choose-arch': chooseArchCase, integration: integrationCase, season: seasonCase, eai: eaiCase, metrics: metricsCase,
};

/** The right answers of a task, to prove each generated case is solvable and every checker accepts them. */
function solve(t: Task) {
  switch (t.kind) {
    case 'classify': return checkClassify(t, Object.fromEntries(t.items.map((i) => [i.id, i.bin])));
    case 'order': return checkOrder(t, t.steps.map((s) => s.id));
    case 'numbers': return checkNumbers(t, Object.fromEntries(t.fields.map((f) => [f.id, f.answer])));
    case 'choice': return checkChoice(t, t.options.filter((o) => o.correct).map((o) => o.id));
    case 'checklist': return t.points.map((_, i) => ({ id: String(i), ok: true }));
  }
}

describe('lab framework: every lab, default and generated cases', () => {
  for (const [slug, build] of Object.entries(BUILDERS)) {
    it(`${slug}: solvable, sections exist, bins and steps consistent`, () => {
      for (const seed of [0, 1, 2, 3, 17, 99, 12345]) {
        const lab = build(seed);
        expect(lab.tasks.length).toBeGreaterThan(0);
        for (const t of lab.tasks) {
          expect(t.hints).toHaveLength(3);
          expect(solve(t).every((r) => r.ok), `${slug}/${t.id} seed ${seed}`).toBe(true);
          if (t.kind === 'classify') for (const it of t.items) { expect(t.bins.map((b) => b.id)).toContain(it.bin); expect(sec.has(it.section), it.section).toBe(true); }
          if (t.kind === 'order') { expect(new Set(t.steps.map((s) => s.id)).size).toBe(t.steps.length); expect(sec.has(t.section)).toBe(true); }
          if (t.kind === 'numbers') for (const f of t.fields) { expect(sec.has(f.section)).toBe(true); expect(f.diagnose?.(f.answer) ?? null, `${slug}/${f.id}: the right answer is never diagnosed`).toBeNull(); }
          if (t.kind === 'choice') expect(t.options.filter((o) => o.correct)).toHaveLength(1);
        }
      }
    });
  }

  it('a wrong answer always comes with a diagnosis and a section', () => {
    const t = buildArchCase(0).tasks.find((x) => x.id === 'layers')!;
    if (t.kind !== 'classify') throw new Error();
    const res = checkClassify(t, Object.fromEntries(t.items.map((i) => [i.id, 'presentation'])));
    const bad = res.filter((r) => !r.ok);
    expect(bad.length).toBeGreaterThan(0);
    for (const r of bad) { expect(r.diagnosis?.msg).toBeTruthy(); expect(sec.has(r.diagnosis!.section)).toBe(true); }
    // the specific diagnosis: business rules are not in the presentation layer
    expect(res.find((r) => r.id === 'rules')!.diagnosis!.msg).toContain('طبقة العرض لا تعالج البيانات');
  });

  it('order: a misplaced step names where it belongs', () => {
    const t = changeCase(0).tasks.find((x) => x.kind === 'order')!;
    if (t.kind !== 'order') throw new Error();
    const ids = t.steps.map((s) => s.id);
    const res = checkOrder(t, [ids[2], ids[1], ids[0], ids[3]]);
    expect(res.map((r) => r.ok)).toEqual([false, true, false, true]);
    expect(res[0].diagnosis!.msg).toContain('مكانها الخطوة 3');
  });
});

describe('لجنة الاختيار (4.3)', () => {
  it('the ten steps are the step headings of 4.3, in order', () => {
    const heads = getChapter(4).sections.find((s) => s.num === '4.3')!.blocks
      .filter((b) => b.k === 'h').map((b) => (b.k === 'h' ? b.raw.replace(/^الخطوة \d+:\s*/, '') : ''));
    expect(heads).toEqual(TEN_STEPS);
  });

  it('default offers: the cheapest license is not the lowest TCO over 5 years', () => {
    expect(DEFAULT_OFFERS.map((o) => tco(o, 5))).toEqual([440_000, 365_000, 340_000]);
    expect(quotedTotal(DEFAULT_OFFERS[0])).toBe(314_000);
  });

  it('diagnoses: another period, forgotten training or migration, 15% as fixed, one year', () => {
    const a = DEFAULT_OFFERS[0];
    expect(diagnoseTco(a, 5, 314_000)).toContain('الفترة نفسها');
    expect(diagnoseTco(a, 5, 410_000)).toContain('نسيت التدريب');
    expect(diagnoseTco(a, 5, 420_000)).toContain('ترحيلها');
    expect(diagnoseTco(a, 5, 506_000)).toContain('ليست نسبة ثابتة');
    expect(diagnoseTco(a, 5, 248_000)).toContain('سنة واحدة');
    expect(diagnoseTco(a, 5, 440_000)).toBeNull();
  });

  it('generated offers: TCO is one-time costs plus yearly costs × the common period', () => {
    for (let seed = 1; seed < 60; seed++) {
      const { offers, years } = generateOffers(seed);
      expect([3, 4, 5, 6]).toContain(years);
      for (const o of offers) {
        const once = (o.licenseYearly ? 0 : o.license) + o.implementation + o.migration + (o.trainingIncluded ? 0 : o.training);
        const yearly = (o.licenseYearly ? o.license : 0) + o.hostingYearly + o.supportYearly;
        expect(tco(o, years)).toBe(once + yearly * years);
      }
    }
  });

  it('the 15% is always described as possible, not fixed', () => {
    const src = fs.readFileSync('src/lib/labs/selection.ts', 'utf8');
    for (const m of src.matchAll(/15%/g)) expect(src.slice(m.index! - 60, m.index! + 120)).toMatch(/محتملة|ليست نسبة ثابتة/);
  });
});

describe('طلب تغيير واختر الفئة (4.5، 4.17)', () => {
  it('the four change steps are verbatim from 4.5', () => {
    for (const s of CHANGE_STEPS) expect(sec.get('4.5')).toContain(norm(s));
  });

  it('default organisations: the 500-employee factory with 25 users is Tier III; rifd is Tier II', () => {
    expect(DEFAULT_ORGS.map((o) => o.tier)).toEqual(['III', 'II', 'I']);
    const t = tiersCase(0).tasks[0];
    if (t.kind !== 'classify') throw new Error();
    const res = checkClassify(t, { g0: 'I' });
    expect(res[0].diagnosis!.msg).toContain('لا يساوي بالضرورة عدد الموظفين');
  });

  it('generated organisations: users ≤ employees and the tier follows the rule', () => {
    for (let seed = 1; seed < 60; seed++) for (const o of generateOrgs(seed)) {
      expect(o.users).toBeLessThanOrEqual(o.employees);
      expect(o.tier).toBe(tierFor(o.users, o.complexity));
    }
  });
});

describe('البنية والتكامل (5.11، 5.13، 5.18)', () => {
  it('the purchase and leave flows are verbatim from 5.11 and 5.13', () => {
    for (const s of PO_FLOW) expect(sec.get('5.11'), s).toContain(norm(s));
    for (const s of LEAVE_FLOW) expect(sec.get('5.13'), s).toContain(norm(s));
  });

  it('accuracy (5.12): no lab step says the purchase order deducts («يُخصم») from inventory', () => {
    expect(PO_FLOW.join(' ')).not.toMatch(/يُخصم|يخصم/);
    expect(PO_FLOW.join(' ')).toContain('سجل مواد قيد التوريد');
  });

  it('accuracy: no lab rests on Forms / Routing / E-Commerce Integration or on «مباشرة/نادرًا» alone', () => {
    const src = ['architecture', 'contract', 'selection', 'supply'].map((f) => fs.readFileSync(`src/lib/labs/${f}.ts`, 'utf8')).join('\n');
    expect(src).not.toMatch(/\bForms\b|\bRouting\b|E-Commerce Integration|يتفاعل معها المستخدمون مباشرة|نادرًا ما يتعاملون/);
  });

  it('more requests slow a single tier most and an N-tier least', () => {
    const order: Arch[] = ['single', 'two', 'three', 'n'];
    for (const load of [2, 3, 5]) {
      const s = order.map((a) => loadEffect(a, load).slowdown);
      expect([...s].sort((x, y) => y - x)).toEqual(s);
    }
    expect(loadEffect('single', 1).slowdown).toBe(1);
  });
});

describe('موسم الحقائب، مسار EAI، حاسبة المقاييس (6.6، 6.11، 6.12)', () => {
  it('the simulator: each investment lever raises cost and service; the training goal is reachable', () => {
    const base = simulate(DEFAULT_LEVERS);
    for (const k of ['facility', 'safety', 'shipping'] as const) {
      const s = simulate({ ...DEFAULT_LEVERS, [k]: 1 });
      expect(s.cost).toBeGreaterThan(base.cost);
      expect(s.service).toBeGreaterThan(base.service);
    }
    const s = simulate({ facility: 1, safety: 0, shipping: 1, sharing: 1, suppliers: 1, discount: 1 });
    expect(s.service).toBeGreaterThanOrEqual(75);
    expect(s.cost).toBeLessThanOrEqual(70);
  });

  it('the EAI steps are the four steps of 6.11', () => {
    for (const s of EAI_STEPS) expect(sec.get('6.11')).toContain(norm(s.step));
  });

  it('default metrics are the guide\'s: 20 days, 90%, 5 days, 95%, 5%', () => {
    expect(metricsOf(DEFAULT_METRICS)).toEqual({ cash: 20, fill: 90, lead: 5, onTime: 95, logistics: 5 });
  });

  it('diagnoses: inverted ratio, a decimal instead of a percentage, days subtracted the wrong way', () => {
    const t = metricsCase(0).tasks[0];
    if (t.kind !== 'numbers') throw new Error();
    const f = (id: string) => t.fields.find((x) => x.id === id)!;
    expect(f('fill').diagnose!(111.1)).toContain('قلبت البسط والمقام');
    expect(f('onTime').diagnose!(0.95)).toContain('اضربها في 100');
    expect(f('cash').diagnose!(-20)).toContain('طرحت الأيام بالعكس');
    expect(f('lead').diagnose!(-5)).toContain('طرحت الأيام بالعكس');
  });

  it('generated metrics stay realistic: positive days, percentages within 0–100', () => {
    for (let seed = 1; seed < 80; seed++) {
      const m = metricsOf(generateMetrics(seed));
      expect(m.cash).toBeGreaterThan(0);
      expect(m.lead).toBeGreaterThan(0);
      for (const p of [m.fill, m.onTime, m.logistics]) { expect(p).toBeGreaterThan(0); expect(p).toBeLessThanOrEqual(100); }
    }
  });

  it('efficiency vs responsiveness: mixing them is diagnosed', () => {
    const t = metricsCase(0).tasks[1];
    if (t.kind !== 'classify') throw new Error();
    const res = checkClassify(t, { k1: 'resp', k4: 'eff' });
    expect(res.find((r) => r.id === 'k1')!.diagnosis!.msg).toContain('خلطت بين الكفاءة والاستجابة');
    expect(res.find((r) => r.id === 'k4')!.diagnosis!.msg).toContain('خلطت بين الكفاءة والاستجابة');
  });
});
