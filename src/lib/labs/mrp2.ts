/**
 * MRP II for the RF-101 order (section 2.20). Pure functions, unit-tested against the content.
 */
import { DEFAULT_PARTS, DEFAULT_WEEKS, runMrp, type Part } from './mrp';
import { NOUNS, formatCount } from '../arabic';

export interface Resources {
  machinePerDesk: number; // 1.5 h
  laborPerDesk: number;   // 2 h
  machineCap: number;     // 18 h / week
  laborCap: number;       // 24 h / week
  deskCap: number;        // 12 desks / week
  laborRate: number;      // 30 SAR / h (normal)
  laborOtRate: number;    // 45 SAR / h (overtime)
  machineOtRate: number;  // 120 SAR / h (overtime machine time, table «ثامنًا»)
}

export const DEFAULT_RESOURCES: Resources = {
  machinePerDesk: 1.5, laborPerDesk: 2, machineCap: 18, laborCap: 24, deskCap: 12,
  laborRate: 30, laborOtRate: 45, machineOtRate: 120,
};

/** Unit cost of purchased materials (table «سابعًا»). Drawer units are assembled, so they have no purchase cost. */
export const DEFAULT_UNIT_COST: Record<string, number> = {
  'WT-101': 120, 'LG-101': 25, 'DR-101': 45, 'HD-101': 10, 'SC-101': 0.5, 'PK-101': 15,
};

export interface CapacityRow { key: 'machine' | 'labor' | 'desks'; label: string; formula: string; required: number; available: number; shortage: number }
export interface WeekCapacity { week: number; desks: number; rows: CapacityRow[]; feasible: number; shortDesks: number; ok: boolean }

export function capacity(desks: number, r: Resources = DEFAULT_RESOURCES, week = 1): WeekCapacity {
  const rows: CapacityRow[] = [
    { key: 'machine', label: 'ساعات تشغيل الآلات', formula: `${r.machinePerDesk} × ${desks}`, required: r.machinePerDesk * desks, available: r.machineCap, shortage: 0 },
    { key: 'labor', label: 'ساعات العمل', formula: `${r.laborPerDesk} × ${desks}`, required: r.laborPerDesk * desks, available: r.laborCap, shortage: 0 },
    { key: 'desks', label: 'الطاقة الإنتاجية', formula: formatCount(desks, NOUNS.desk), required: desks, available: r.deskCap, shortage: 0 },
  ];
  rows.forEach((x) => (x.shortage = round(Math.max(0, x.required - x.available))));
  const feasible = Math.min(Math.floor(r.machineCap / r.machinePerDesk), Math.floor(r.laborCap / r.laborPerDesk), r.deskCap);
  const shortDesks = Math.max(0, desks - feasible);
  return { week, desks, rows, feasible, shortDesks, ok: rows.every((x) => x.shortage === 0) };
}

export interface MaterialCost { code: string; name: string; net: number; unit: number; total: number }

export function materialCosts(parts: Part[] = DEFAULT_PARTS, weeks: number[] = DEFAULT_WEEKS, unit = DEFAULT_UNIT_COST) {
  const mrp = runMrp(parts, weeks);
  const byCode = new Map<string, MaterialCost>();
  for (const w of mrp) {
    for (const o of w.orders) {
      if (!(o.code in unit)) continue; // assembled in-house
      const c = byCode.get(o.code) ?? { code: o.code, name: o.name, net: 0, unit: unit[o.code], total: 0 };
      c.net += o.qty;
      c.total = round(c.net * c.unit);
      byCode.set(o.code, c);
    }
  }
  const rows = parts.filter((p) => byCode.has(p.code)).map((p) => byCode.get(p.code)!);
  return { rows, total: round(rows.reduce((a, b) => a + b.total, 0)) };
}

export function overtime(weeks: number[] = DEFAULT_WEEKS, r: Resources = DEFAULT_RESOURCES) {
  const caps = weeks.map((d, i) => capacity(d, r, i + 1));
  const machineHours = round(caps.reduce((a, c) => a + c.rows[0].shortage, 0));
  const laborHours = round(caps.reduce((a, c) => a + c.rows[1].shortage, 0));
  const machineCost = round(machineHours * r.machineOtRate);
  const laborCost = round(laborHours * r.laborOtRate);
  return { machineHours, laborHours, machineCost, laborCost, total: round(machineCost + laborCost) };
}

export type AlternativeId = 'overtime' | 'postpone' | 'subcontract' | 'shift';

/** The four alternatives — action, advantage and impact copied from table «خامسًا». */
export const ALTERNATIVES: { id: AlternativeId; n: number; action: string; en?: string; advantage: string; impact: string }[] = [
  { id: 'overtime', n: 1, action: 'تشغيل ساعات إضافية', en: 'Overtime', advantage: 'تسليم الطلب كاملًا في موعده', impact: 'زيادة التكلفة' },
  { id: 'postpone', n: 2, action: 'تأجيل 3 مكاتب للأسبوع الثالث', advantage: 'عدم تحمل تكلفة إضافية', impact: 'تأخر طلب العميل' },
  { id: 'subcontract', n: 3, action: 'الاستعانة بمصنع خارجي', en: 'Subcontracting', advantage: 'الالتزام بموعد التسليم', impact: 'تكلفة ومخاطر جودة' },
  { id: 'shift', n: 4, action: 'إضافة وردية (شِفت) عمل مؤقتة', advantage: 'زيادة الطاقة الإنتاجية', impact: 'تحتاج إلى عمال وتجهيزات' },
];

export interface Plan {
  materials: ReturnType<typeof materialCosts>;
  ot: ReturnType<typeof overtime>;
  weeks: WeekCapacity[];
  /** financing = materials + overtime (4,645 + 810 = 5,455 at defaults) */
  financing: number;
}

export function plan(parts: Part[] = DEFAULT_PARTS, weeks: number[] = DEFAULT_WEEKS, r: Resources = DEFAULT_RESOURCES, unit = DEFAULT_UNIT_COST): Plan {
  const materials = materialCosts(parts, weeks, unit);
  const ot = overtime(weeks, r);
  return { materials, ot, weeks: weeks.map((d, i) => capacity(d, r, i + 1)), financing: round(materials.total + ot.total) };
}

/** Outcome of choosing an alternative for the over-loaded weeks. Only numbers the content defines are computed. */
export function alternativeOutcome(id: AlternativeId, weeks: number[] = DEFAULT_WEEKS, r: Resources = DEFAULT_RESOURCES) {
  const caps = weeks.map((d, i) => capacity(d, r, i + 1));
  const short = caps.reduce((a, c) => a + c.shortDesks, 0);
  if (id === 'overtime') {
    const ot = overtime(weeks, r);
    return { onTime: true, extraCost: ot.total as number | null, deferredDesks: 0, ot };
  }
  if (id === 'postpone') return { onTime: short === 0, extraCost: 0, deferredDesks: short };
  // no figures in the content for these two — qualitative only
  return { onTime: true, extraCost: null, deferredDesks: 0 };
}

export function round(n: number): number {
  return Math.round(n * 100) / 100;
}
