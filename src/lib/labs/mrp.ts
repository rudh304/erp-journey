/**
 * MRP for the RF-101 desk (section 2.18). Pure functions — no UI — so the defaults can be
 * unit-tested against the content tables.
 *
 * Logic, as in the content:
 *   gross = parent quantity × quantity per parent
 *   net   = max(0, gross − available − scheduled receipts)
 * Week 2 starts from what is left after week 1. Level-2 parts are exploded from the drawer
 * units that must be assembled (the net requirement of DU-101), not from its gross.
 */

export type OrderKind = 'purchase' | 'assembly' | 'purchase-or-make';

export interface Part {
  code: string;
  name: string;
  en: string;
  level: 1 | 2;
  parent: string; // RF-101 for level 1, DU-101 for level 2
  qtyPer: number;
  kind: OrderKind;
  onHand: number;
  scheduled: number;
  leadTime: string;
}

/** BOM + inventory records exactly as in 2.18 (steps 2 and 3). */
export const DEFAULT_PARTS: Part[] = [
  { code: 'WT-101', name: 'سطح خشبي', en: 'Wooden Top', level: 1, parent: 'RF-101', qtyPer: 1, kind: 'purchase', onHand: 10, scheduled: 0, leadTime: '5 أيام' },
  { code: 'LG-101', name: 'أرجل', en: 'Legs', level: 1, parent: 'RF-101', qtyPer: 4, kind: 'purchase', onHand: 60, scheduled: 0, leadTime: '4 أيام' },
  { code: 'DU-101', name: 'وحدة أدراج', en: 'Drawer Unit', level: 1, parent: 'RF-101', qtyPer: 2, kind: 'assembly', onHand: 0, scheduled: 0, leadTime: 'يوم واحد' },
  { code: 'DR-101', name: 'جسم درج', en: 'Drawer Body', level: 2, parent: 'DU-101', qtyPer: 1, kind: 'purchase-or-make', onHand: 20, scheduled: 0, leadTime: '6 أيام' },
  { code: 'HD-101', name: 'مقبض', en: 'Handle', level: 2, parent: 'DU-101', qtyPer: 1, kind: 'purchase', onHand: 30, scheduled: 0, leadTime: '3 أيام' },
  { code: 'SC-101', name: 'مسامير', en: 'Screws', level: 1, parent: 'RF-101', qtyPer: 20, kind: 'purchase', onHand: 300, scheduled: 0, leadTime: 'يومان' },
  { code: 'PK-101', name: 'وحدة تغليف', en: 'Packaging Unit', level: 1, parent: 'RF-101', qtyPer: 1, kind: 'purchase', onHand: 12, scheduled: 0, leadTime: '3 أيام' },
];

export const DEFAULT_WEEKS = [10, 15];

export const ORDER_LABEL: Record<OrderKind, string> = {
  purchase: 'أمر شراء',
  assembly: 'أمر تجميع داخلي',
  'purchase-or-make': 'أمر شراء أو تصنيع',
};

export interface Line {
  code: string;
  name: string;
  level: 1 | 2;
  qtyPer: number;
  /** quantity of the parent driving this line (desks, or drawer units to assemble) */
  parentQty: number;
  gross: number;
  available: number;
  scheduled: number;
  net: number;
  used: number;
  remaining: number;
}

export interface WeekResult {
  week: number;
  desks: number;
  lines: Line[];
  /** drawer units to assemble this week (net requirement of DU-101) */
  assemble: number;
  orders: { code: string; name: string; kind: OrderKind; qty: number }[];
}

export function runMrp(parts: Part[] = DEFAULT_PARTS, weeks: number[] = DEFAULT_WEEKS): WeekResult[] {
  const balance = new Map(parts.map((p) => [p.code, p.onHand]));
  const sched = new Map(parts.map((p) => [p.code, p.scheduled]));
  const results: WeekResult[] = [];

  weeks.forEach((desks, wi) => {
    const lines: Line[] = [];
    const line = (p: Part, parentQty: number): Line => {
      const gross = parentQty * p.qtyPer;
      const available = balance.get(p.code)!;
      const scheduled = sched.get(p.code)!;
      const net = Math.max(0, gross - available - scheduled);
      const used = gross;
      // whatever is short is ordered and consumed, so nothing of it is left over
      const remaining = Math.max(0, available + scheduled - gross);
      balance.set(p.code, remaining);
      sched.set(p.code, 0); // scheduled receipts arrive once
      return { code: p.code, name: p.name, level: p.level, qtyPer: p.qtyPer, parentQty, gross, available, scheduled, net, used, remaining };
    };

    const level1 = parts.filter((p) => p.level === 1).map((p) => line(p, desks));
    const du = level1.find((l) => l.code === 'DU-101');
    const assemble = du?.net ?? 0;
    const level2 = parts.filter((p) => p.level === 2).map((p) => line(p, assemble));
    // assembled drawer units go straight into the desks
    if (du) balance.set('DU-101', du.remaining);
    lines.push(...level1, ...level2);

    const orders = lines
      .filter((l) => l.net > 0)
      .map((l) => {
        const p = parts.find((x) => x.code === l.code)!;
        return { code: l.code, name: p.name, kind: p.kind, qty: l.net };
      });
    // same order as the content's planned-orders table (BOM order)
    orders.sort((a, b) => parts.findIndex((p) => p.code === a.code) - parts.findIndex((p) => p.code === b.code));
    results.push({ week: wi + 1, desks, lines, assemble, orders });
  });
  return results;
}

/** Parts short in a given week (for colouring the BOM tree). */
export const shortages = (w: WeekResult) => new Set(w.lines.filter((l) => l.net > 0).map((l) => l.code));
