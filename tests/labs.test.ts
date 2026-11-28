/**
 * The labs must reproduce the content's numbers exactly at their default values
 * (site-kit/content/22_ch2c.md §2.18 and 23_ch2d.md §2.20).
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_PARTS, runMrp, type Part } from '../src/lib/labs/mrp';
import { alternativeOutcome, capacity, materialCosts, overtime, plan } from '../src/lib/labs/mrp2';

const pick = (rows: { code: string }[], keys: string[]) => (code: string) => {
  const r = rows.find((x) => x.code === code) as Record<string, unknown>;
  return keys.map((k) => r[k]);
};

describe('MRP (2.18) at defaults', () => {
  const [w1, w2] = runMrp();

  it('week 1 level 1: gross / available / net', () => {
    const g = pick(w1.lines, ['qtyPer', 'gross', 'available', 'net']);
    expect(g('WT-101')).toEqual([1, 10, 10, 0]);
    expect(g('LG-101')).toEqual([4, 40, 60, 0]);
    expect(g('DU-101')).toEqual([2, 20, 0, 20]); // «20 وحدة للتجميع»
    expect(g('SC-101')).toEqual([20, 200, 300, 0]);
    expect(g('PK-101')).toEqual([1, 10, 12, 0]);
  });

  it('week 1 level 2: exploded from 20 drawer units', () => {
    expect(w1.assemble).toBe(20);
    const g = pick(w1.lines, ['qtyPer', 'parentQty', 'gross', 'available', 'net']);
    expect(g('DR-101')).toEqual([1, 20, 20, 20, 0]);
    expect(g('HD-101')).toEqual([1, 20, 20, 30, 0]);
  });

  it('week 1 needs no purchase (only the internal assembly of 20 drawer units)', () => {
    expect(w1.orders).toEqual([{ code: 'DU-101', name: 'وحدة أدراج', kind: 'assembly', qty: 20 }]);
  });

  it('balance after week 1', () => {
    const g = pick(w1.lines, ['available', 'used', 'remaining']);
    expect(g('WT-101')).toEqual([10, 10, 0]);
    expect(g('LG-101')).toEqual([60, 40, 20]);
    expect(g('DR-101')).toEqual([20, 20, 0]);
    expect(g('HD-101')).toEqual([30, 20, 10]);
    expect(g('SC-101')).toEqual([300, 200, 100]);
    expect(g('PK-101')).toEqual([12, 10, 2]);
  });

  it('week 2 level 1 and level 2', () => {
    const g = pick(w2.lines, ['gross', 'available', 'net']);
    expect(g('WT-101')).toEqual([15, 0, 15]);
    expect(g('LG-101')).toEqual([60, 20, 40]);
    expect(g('DU-101')).toEqual([30, 0, 30]);
    expect(g('SC-101')).toEqual([300, 100, 200]);
    expect(g('PK-101')).toEqual([15, 2, 13]);
    expect(g('DR-101')).toEqual([30, 0, 30]);
    expect(g('HD-101')).toEqual([30, 10, 20]);
  });

  it('the seven planned orders', () => {
    expect(w2.orders.map((o) => [o.code, o.kind, o.qty])).toEqual([
      ['WT-101', 'purchase', 15],
      ['LG-101', 'purchase', 40],
      ['DU-101', 'assembly', 30],
      ['DR-101', 'purchase-or-make', 30],
      ['HD-101', 'purchase', 20],
      ['SC-101', 'purchase', 200],
      ['PK-101', 'purchase', 13],
    ]);
  });

  it('think box: with 0 handles left after week 1 we buy 30', () => {
    const parts: Part[] = DEFAULT_PARTS.map((p) => (p.code === 'HD-101' ? { ...p, onHand: 20 } : p));
    const [, wk2] = runMrp(parts);
    expect(wk2.lines.find((l) => l.code === 'HD-101')!.available).toBe(0);
    expect(wk2.orders.find((o) => o.code === 'HD-101')!.qty).toBe(30);
  });
});

describe('MRP II (2.20) at defaults', () => {
  it('week 1 capacity is sufficient', () => {
    const c = capacity(10);
    expect(c.rows.map((r) => [r.required, r.available, r.shortage])).toEqual([[15, 18, 0], [20, 24, 0], [10, 12, 0]]);
    expect(c.ok).toBe(true);
  });

  it('week 2 shortages: 4.5 machine hours, 6 labour hours, 3 desks', () => {
    const c = capacity(15, undefined, 2);
    expect(c.rows.map((r) => [r.required, r.available, r.shortage])).toEqual([[22.5, 18, 4.5], [30, 24, 6], [15, 12, 3]]);
    expect(c.shortDesks).toBe(3);
  });

  it('material cost = 4,645', () => {
    const m = materialCosts();
    expect(m.rows.map((r) => [r.code, r.net, r.unit, r.total])).toEqual([
      ['WT-101', 15, 120, 1800],
      ['LG-101', 40, 25, 1000],
      ['DR-101', 30, 45, 1350],
      ['HD-101', 20, 10, 200],
      ['SC-101', 200, 0.5, 100],
      ['PK-101', 13, 15, 195],
    ]);
    expect(m.total).toBe(4645);
  });

  it('overtime = 540 + 270 = 810', () => {
    expect(overtime()).toEqual({ machineHours: 4.5, laborHours: 6, machineCost: 540, laborCost: 270, total: 810 });
  });

  it('financing = 4,645 + 810 = 5,455', () => {
    expect(plan().financing).toBe(5455);
  });

  it('alternatives: overtime keeps the date for 810, postponing defers 3 desks at no extra cost', () => {
    expect(alternativeOutcome('overtime')).toMatchObject({ onTime: true, extraCost: 810 });
    expect(alternativeOutcome('postpone')).toMatchObject({ onTime: false, extraCost: 0, deferredDesks: 3 });
    expect(alternativeOutcome('subcontract').extraCost).toBeNull();
    expect(alternativeOutcome('shift').extraCost).toBeNull();
  });
});

describe('exam scenarios 3 and 4 use the same engines', () => {
  it('blenders: 20 × (1 motor, 3 blades), stock 8 motors / 30 blades → net 12 and 30; 10 h needed vs 8 → short 2 h', () => {
    const parts: Part[] = [
      { code: 'M', name: 'محرك', en: 'Motor', level: 1, parent: 'X', qtyPer: 1, kind: 'purchase', onHand: 8, scheduled: 0, leadTime: '' },
      { code: 'B', name: 'شفرة', en: 'Blade', level: 1, parent: 'X', qtyPer: 3, kind: 'purchase', onHand: 30, scheduled: 0, leadTime: '' },
    ];
    const [w] = runMrp(parts, [20]);
    expect(w.orders.map((o) => [o.code, o.qty])).toEqual([['M', 12], ['B', 30]]);
    const c = capacity(20, { machinePerDesk: 0.5, laborPerDesk: 0, machineCap: 8, laborCap: 1e9, deskCap: 1e9, laborRate: 0, laborOtRate: 0, machineOtRate: 0 });
    expect([c.rows[0].required, c.rows[0].shortage]).toEqual([10, 2]);
  });
});
