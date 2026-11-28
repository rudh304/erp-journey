import { useMemo, useState } from 'react';
import { RotateCcw, CircleCheck, CircleAlert, FlaskConical } from 'lucide-react';
import { DEFAULT_PARTS, DEFAULT_WEEKS, ORDER_LABEL, runMrp, shortages, type Part, type WeekResult } from '../../../lib/labs/mrp';
import { NumField, Table, Match, Count } from './ui';
import { NOUNS, formatCount } from '../../../lib/arabic';

const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;

const same = (a: Part[], w: number[]) =>
  w.every((x, i) => x === DEFAULT_WEEKS[i]) &&
  a.every((p, i) => p.onHand === DEFAULT_PARTS[i].onHand && p.scheduled === DEFAULT_PARTS[i].scheduled && p.qtyPer === DEFAULT_PARTS[i].qtyPer);

/* ---------- BOM tree ---------- */
// x positions in RTL reading order (first BOM line on the right)
const L1 = ['WT-101', 'LG-101', 'DU-101', 'SC-101', 'PK-101'];
const X1 = [680, 530, 380, 230, 80];
const L2 = ['DR-101', 'HD-101'];
const X2 = [455, 305];
const W = 136;
const H = 58;

function BomTree({ parts, week, selected, onSelect }: { parts: Part[]; week: WeekResult; selected: string; onSelect: (c: string) => void }) {
  const short = shortages(week);
  const node = (code: string, x: number, y: number, title: string, sub: string) => {
    const isShort = short.has(code);
    const line = week.lines.find((l) => l.code === code);
    return (
      <g
        key={code}
        className={`bom-node${isShort ? ' is-short' : ''}${selected === code ? ' is-sel' : ''}${code === 'RF-101' ? ' is-root' : ''}`}
        transform={`translate(${x - W / 2},${y})`}
        role="button"
        tabIndex={0}
        aria-pressed={selected === code}
        aria-label={`${title} ${code}${line ? `: إجمالي ${line.gross}، متاح ${line.available}، صافي ${line.net}` : ''}${isShort ? '، فيه عجز' : ''}`}
        onClick={() => onSelect(code)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(code); } }}
      >
        <rect width={W} height={H} rx={10} />
        <text x={W / 2} y={23} textAnchor="middle" className="bom-t">{title}</text>
        <text x={W / 2} y={44} textAnchor="middle" className="bom-s" direction="ltr">{sub}</text>
      </g>
    );
  };
  const p = (c: string) => parts.find((x) => x.code === c)!;
  return (
    <svg className="bom" viewBox="0 0 760 290" role="group" aria-label={`شجرة قائمة المواد — الأسبوع ${week.week}`}>
      <g className="bom-edges">
        {X1.map((x, i) => <path key={i} d={`M380 ${16 + H} V100 H${x} V120`} />)}
        {X2.map((x, i) => <path key={i} d={`M380 ${120 + H} V200 H${x} V218`} />)}
      </g>
      {L1.map((c, i) => <text key={`q${c}`} x={X1[i] + 6} y={112} className="bom-q" textAnchor="start" direction="ltr">×{p(c).qtyPer}</text>)}
      {L2.map((c, i) => <text key={`q${c}`} x={X2[i] + 6} y={212} className="bom-q" textAnchor="start" direction="ltr">×{p(c).qtyPer}</text>)}
      {node('RF-101', 380, 16, 'مكتب خشبي', 'RF-101 · L0')}
      {L1.map((c, i) => node(c, X1[i], 120, p(c).name, `${c} · L1`))}
      {L2.map((c, i) => node(c, X2[i], 218, p(c).name, `${c} · L2`))}
    </svg>
  );
}

/* ---------- lab ---------- */
export default function MrpLab() {
  const [weeks, setWeeks] = useState<number[]>(DEFAULT_WEEKS);
  const [parts, setParts] = useState<Part[]>(DEFAULT_PARTS);
  const [treeWeek, setTreeWeek] = useState(1);
  const [sel, setSel] = useState('DU-101');

  const res = useMemo(() => runMrp(parts, weeks), [parts, weeks]);
  const isDefault = same(parts, weeks);
  const set = (code: string, key: 'onHand' | 'scheduled' | 'qtyPer', v: number) =>
    setParts((ps) => ps.map((p) => (p.code === code ? { ...p, [key]: v } : p)));
  const reset = () => { setWeeks(DEFAULT_WEEKS); setParts(DEFAULT_PARTS); };
  const handlesZero = () => { reset(); setParts(DEFAULT_PARTS.map((p) => (p.code === 'HD-101' ? { ...p, onHand: 20 } : p))); };

  const wk = res[treeWeek - 1] ?? res[0];
  const selLine = wk.lines.find((l) => l.code === sel);
  const l1 = (w: WeekResult) => w.lines.filter((l) => l.level === 1);
  const l2 = (w: WeekResult) => w.lines.filter((l) => l.level === 2);
  const netCell = (l: WeekResult['lines'][number]) =>
    l.code === 'DU-101' && l.net > 0 ? <strong>{formatCount(l.net, NOUNS.unit)} للتجميع</strong> : l.net > 0 ? <strong className="n">{l.net}</strong> : l.net;

  return (
    <div className="lab">
      <section className="lab-panel" aria-labelledby="mrp-in">
        <div className="lab-head">
          <h2 id="mrp-in">المدخلات</h2>
          <div className="lab-btns">
            <button type="button" className="btn" onClick={handlesZero}><FlaskConical {...icon} />سؤال 2.18: رصيد المقابض بعد الأسبوع الأول = 0</button>
            <button type="button" className="btn" onClick={reset}><RotateCcw {...icon} />القيم الافتراضية</button>
          </div>
        </div>
        <h3>جدول الإنتاج الرئيسي MPS — RF-101 مكتب خشبي</h3>
        <div className="nf-row">
          {weeks.map((w, i) => (
            <NumField key={i} id={`wk${i}`} label={`الأسبوع ${i === 0 ? 'الأول' : 'الثاني'}`} value={w} suffix="مكتب"
              onChange={(v) => setWeeks((ws) => ws.map((x, j) => (j === i ? Math.round(v) : x)))} />
          ))}
          <div className="nf-total">الإجمالي: <strong>{weeks.reduce((a, b) => a + b, 0)}</strong> مكتبًا</div>
        </div>
        <h3>قائمة المواد BOM وسجلات المخزون</h3>
        <Table
          head={['المستوى', 'رمز الصنف', 'المكوّن', 'الكمية لكل أب', 'المخزون المتاح', 'الطلبيات المجدولة', 'مدة التوريد']}
          rows={parts.map((p) => [
            p.level,
            <bdi dir="ltr">{p.code}</bdi>,
            <>{p.name} <span className="term" dir="ltr" lang="en">{p.en}</span></>,
            <NumField id={`q-${p.code}`} label={<span className="visually-hidden">الكمية لكل أب — {p.name}</span>} value={p.qtyPer} onChange={(v) => set(p.code, 'qtyPer', v)} />,
            <NumField id={`oh-${p.code}`} label={<span className="visually-hidden">المخزون المتاح — {p.name}</span>} value={p.onHand} onChange={(v) => set(p.code, 'onHand', Math.round(v))} />,
            <NumField id={`sc-${p.code}`} label={<span className="visually-hidden">الطلبيات المجدولة — {p.name}</span>} value={p.scheduled} onChange={(v) => set(p.code, 'scheduled', Math.round(v))} />,
            p.leadTime,
          ])}
        />
        <Match ok={isDefault}>
          {isDefault
            ? <><CircleCheck {...icon} />القيم الافتراضية مطابقة للقسم 2.18؛ النتائج أدناه هي جداول المحتوى نفسها.</>
            : <><CircleAlert {...icon} />غيّرت القيم: النتائج أدناه سيناريو من عندك، لا جداول المحتوى.</>}
        </Match>
      </section>

      <section className="lab-panel" aria-labelledby="mrp-tree">
        <div className="lab-head">
          <h2 id="mrp-tree">شجرة BOM التفاعلية</h2>
          <div className="chips" role="group" aria-label="أسبوع الشجرة">
            {res.map((w) => (
              <button key={w.week} type="button" className="chip" aria-pressed={treeWeek === w.week} onClick={() => setTreeWeek(w.week)}>الأسبوع {w.week}</button>
            ))}
          </div>
        </div>
        <p className="lab-note">المكوّن الملوّن بالأحمر فيه صافي احتياج (عجز) في الأسبوع المختار. اضغط أي مكوّن لترى حسابه.</p>
        <BomTree parts={parts} week={wk} selected={sel} onSelect={setSel} />
        {selLine ? (
          <p className="lab-detail" aria-live="polite">
            <strong>{selLine.name}</strong> (الأسبوع {wk.week}): الإجمالي{' '}
            <bdi className="calc" dir="ltr">{selLine.parentQty} × {selLine.qtyPer} = {selLine.gross}</bdi>
            {' '}، المتاح <bdi dir="ltr">{selLine.available + selLine.scheduled}</bdi>، الصافي{' '}
            <bdi className="calc" dir="ltr">max(0, {selLine.gross} − {selLine.available + selLine.scheduled}) = {selLine.net}</bdi>
            {selLine.level === 2 && <> — مشتق من {formatCount(wk.assemble, NOUNS.unit)} أدراج يجب تجميعها.</>}
          </p>
        ) : (
          <p className="lab-detail">المكتب RF-101 هو المنتج النهائي (المستوى 0): الكمية المطلوبة {wk.desks} من جدول MPS.</p>
        )}
      </section>

      {res.map((w) => (
        <section key={w.week} className="lab-panel" aria-labelledby={`mrp-w${w.week}`}>
          <h2 id={`mrp-w${w.week}`}>تشغيل MRP للأسبوع {w.week === 1 ? 'الأول' : 'الثاني'} (<Count v={w.desks} f={NOUNS.desk} />)</h2>
          <h3>احتياجات المستوى الأول</h3>
          <Table
            head={['المكوّن', 'الكمية لكل مكتب', 'الاحتياج الإجمالي', w.week === 1 ? 'المخزون المتاح' : 'الرصيد المتبقي', 'صافي الاحتياج']}
            rows={l1(w).map((l) => [l.name, l.qtyPer, l.gross, l.available + l.scheduled, netCell(l)])}
          />
          <h3>احتياجات وحدة الأدراج (المستوى الثاني): تجميع {formatCount(w.assemble, NOUNS.unit)} أدراج</h3>
          <Table
            head={['المكوّن', 'الكمية لكل وحدة', 'عدد وحدات الأدراج', 'الاحتياج الإجمالي', 'المتاح', 'صافي الاحتياج']}
            rows={l2(w).map((l) => [l.name, l.qtyPer, l.parentQty, l.gross, l.available + l.scheduled, netCell(l)])}
          />
          {w.week === 1 && (
            <>
              <h3>رصيد المخزون بعد الأسبوع الأول</h3>
              <Table
                head={['المكوّن', 'المخزون قبل الإنتاج', 'المستخدم', 'الرصيد المتبقي']}
                rows={w.lines.filter((l) => l.code !== 'DU-101').map((l) => [l.name, l.available + l.scheduled, l.used, l.remaining])}
              />
            </>
          )}
          <h3>الأوامر المخططة <span className="term" dir="ltr" lang="en">Planned Orders</span></h3>
          {w.orders.filter((o) => o.kind !== 'assembly').length === 0 && (
            <p className="lab-result is-ok">لا يوجد احتياج شراء في هذا الأسبوع؛ يكفي المخزون المتاح{w.assemble > 0 ? ` مع تجميع ${formatCount(w.assemble, NOUNS.unit)} أدراج داخليًا` : ''}.</p>
          )}
          {w.orders.length > 0 && (
            <Table head={['رمز الصنف', 'المكوّن', 'الأمر المطلوب', 'الكمية']}
              rows={w.orders.map((o) => [<bdi dir="ltr">{o.code}</bdi>, o.name, ORDER_LABEL[o.kind], o.qty])} />
          )}
        </section>
      ))}
    </div>
  );
}
