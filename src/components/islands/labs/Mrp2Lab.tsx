import { useMemo, useState } from 'react';
import { RotateCcw, CircleCheck, CircleAlert, Clock, Wallet, Truck } from 'lucide-react';
import { DEFAULT_PARTS, DEFAULT_WEEKS } from '../../../lib/labs/mrp';
import { ALTERNATIVES, DEFAULT_RESOURCES, DEFAULT_UNIT_COST, alternativeOutcome, plan, type AlternativeId, type Resources } from '../../../lib/labs/mrp2';
import { num } from '../../../lib/format';
import { NOUNS, countForm, formatCount } from '../../../lib/arabic';
import { NumField, Table, Match, N, Calc, Count } from './ui';

const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;

export default function Mrp2Lab() {
  const [weeks, setWeeks] = useState<number[]>(DEFAULT_WEEKS);
  const [r, setR] = useState<Resources>(DEFAULT_RESOURCES);
  const [unit, setUnit] = useState<Record<string, number>>(DEFAULT_UNIT_COST);
  const [alt, setAlt] = useState<AlternativeId | null>(null);

  const p = useMemo(() => plan(DEFAULT_PARTS, weeks, r, unit), [weeks, r, unit]);
  const isDefault =
    weeks.every((w, i) => w === DEFAULT_WEEKS[i]) &&
    (Object.keys(DEFAULT_RESOURCES) as (keyof Resources)[]).every((k) => r[k] === DEFAULT_RESOURCES[k]) &&
    Object.keys(DEFAULT_UNIT_COST).every((k) => unit[k] === DEFAULT_UNIT_COST[k]);
  const overloaded = p.weeks.filter((w) => !w.ok);
  const outcome = alt ? alternativeOutcome(alt, weeks, r) : null;
  const altInfo = ALTERNATIVES.find((a) => a.id === alt);
  const reset = () => { setWeeks(DEFAULT_WEEKS); setR(DEFAULT_RESOURCES); setUnit(DEFAULT_UNIT_COST); setAlt(null); };
  const setRes = (k: keyof Resources) => (v: number) => setR((x) => ({ ...x, [k]: v }));

  return (
    <div className="lab">
      <section className="lab-panel" aria-labelledby="m2-in">
        <div className="lab-head">
          <h2 id="m2-in">المدخلات: الخطة والموارد</h2>
          <button type="button" className="btn" onClick={reset}><RotateCcw {...icon} />القيم الافتراضية</button>
        </div>
        <div className="nf-row">
          {weeks.map((w, i) => (
            <NumField key={i} id={`m2w${i}`} label={`الأسبوع ${i === 0 ? 'الأول' : 'الثاني'}`} value={w} suffix="مكتب"
              onChange={(v) => setWeeks((ws) => ws.map((x, j) => (j === i ? Math.round(v) : x)))} />
          ))}
        </div>
        <h3>الموارد لكل مكتب والطاقة الأسبوعية</h3>
        <div className="nf-grid">
          <NumField id="m2-mpd" label="وقت تشغيل الآلات لكل مكتب" value={r.machinePerDesk} step={0.5} suffix="ساعة" onChange={setRes('machinePerDesk')} />
          <NumField id="m2-lpd" label="ساعات العمل لكل مكتب" value={r.laborPerDesk} step={0.5} suffix="ساعة" onChange={setRes('laborPerDesk')} />
          <NumField id="m2-mc" label="طاقة الآلات أسبوعيًا" value={r.machineCap} suffix="ساعة" onChange={setRes('machineCap')} />
          <NumField id="m2-lc" label="ساعات عمل العمال أسبوعيًا" value={r.laborCap} suffix="ساعة" onChange={setRes('laborCap')} />
          <NumField id="m2-dc" label="أقصى إنتاج عادي" value={r.deskCap} suffix="مكتب" onChange={setRes('deskCap')} />
          <NumField id="m2-lr" label="تكلفة العمل العادية" value={r.laborRate} suffix="ريال/ساعة" onChange={setRes('laborRate')} />
          <NumField id="m2-lo" label="تكلفة العمل الإضافي" value={r.laborOtRate} suffix="ريال/ساعة" onChange={setRes('laborOtRate')} />
          <NumField id="m2-mo" label="تكلفة تشغيل الآلات الإضافي" value={r.machineOtRate} suffix="ريال/ساعة" onChange={setRes('machineOtRate')} />
        </div>
        <details className="lab-more">
          <summary>تكلفة وحدة المواد</summary>
          <div className="nf-grid">
            {DEFAULT_PARTS.filter((x) => x.code in DEFAULT_UNIT_COST).map((x) => (
              <NumField key={x.code} id={`uc-${x.code}`} label={x.name} value={unit[x.code]} step={0.5} suffix="ريال"
                onChange={(v) => setUnit((u) => ({ ...u, [x.code]: v }))} />
            ))}
          </div>
        </details>
        <Match ok={isDefault}>
          {isDefault
            ? <><CircleCheck {...icon} />القيم الافتراضية مطابقة للقسم 2.20.</>
            : <><CircleAlert {...icon} />غيّرت القيم: هذا سيناريو «ماذا لو» من عندك.</>}
        </Match>
      </section>

      {p.weeks.map((w) => (
        <section key={w.week} className="lab-panel" aria-labelledby={`m2c${w.week}`}>
          <h2 id={`m2c${w.week}`}>فحص قدرة الأسبوع {w.week === 1 ? 'الأول' : 'الثاني'} (<Count v={w.desks} f={NOUNS.desk} />)</h2>
          <Table
            head={['المورد', 'طريقة الحساب', 'المطلوب', 'المتاح', w.ok ? 'النتيجة' : 'العجز']}
            rows={w.rows.map((x) => [
              x.label,
              <Calc>{x.formula}</Calc>,
              x.required,
              x.available,
              x.shortage > 0 ? <strong className="bad"><Count v={x.shortage} f={x.key === 'desks' ? NOUNS.desk : NOUNS.hour} /></strong> : <span className="good">كافية</span>,
            ])}
          />
          {w.ok
            ? <p className="lab-result is-ok">يمكن تنفيذ إنتاج هذا الأسبوع دون ساعات إضافية أو زيادة في الطاقة.</p>
            : <p className="lab-result is-bad">الطاقة العادية لا تكفي إلا لإنتاج <Count v={w.feasible} f={NOUNS.desk} />، بينما يطلب جدول الإنتاج <N v={w.desks} />. هذه المشكلة لا يكتشفها MRP وحده.</p>}
        </section>
      ))}

      <section className="lab-panel" aria-labelledby="m2-alt">
        <h2 id="m2-alt">بدائل MRP II: جرّب «ماذا لو»</h2>
        {overloaded.length === 0 ? (
          <p className="lab-result is-ok">لا يوجد عجز في الطاقة بهذه القيم؛ لا حاجة إلى بدائل.</p>
        ) : (
          <>
            <div className="alt-grid" role="radiogroup" aria-label="اختر بديلًا">
              {ALTERNATIVES.map((a) => (
                <button key={a.id} type="button" role="radio" aria-checked={alt === a.id} className="alt" onClick={() => setAlt(a.id)}>
                  <span className="alt-n">{a.n}</span>
                  <span className="alt-t">{a.action}{a.en && <> <span className="term" dir="ltr" lang="en">{a.en}</span></>}</span>
                </button>
              ))}
            </div>
            {altInfo && outcome && (
              <div className="alt-out" aria-live="polite">
                <dl className="alt-facts">
                  <div><dt>الميزة</dt><dd>{altInfo.advantage}</dd></div>
                  <div><dt>الأثر</dt><dd>{altInfo.impact}</dd></div>
                </dl>
                <div className="kpis">
                  <div className="kpi"><Truck {...icon} /><span>موعد التسليم</span><strong className={outcome.onTime ? 'good' : 'bad'}>{outcome.onTime ? 'يُلتزم به' : `يتأخر ${formatCount(outcome.deferredDesks, NOUNS.desk)}`}</strong></div>
                  <div className="kpi"><Wallet {...icon} /><span>التكلفة الإضافية</span><strong>{outcome.extraCost === null ? 'لا رقم في المقرر' : formatCount(outcome.extraCost, NOUNS.riyal, num)}</strong></div>
                  {alt === 'postpone' && <div className="kpi"><Clock {...icon} /><span>الخطة</span><strong>{weeks[1] - outcome.deferredDesks} في الأسبوع 2، و{outcome.deferredDesks} في الأسبوع 3</strong></div>}
                </div>
                {alt === 'overtime' && outcome.ot && (
                  <>
                    <h3>الخطة المعدّلة</h3>
                    <Table head={['المورد', 'الوقت العادي', 'الوقت الإضافي', 'الإجمالي']} rows={[
                      ['تشغيل الآلات', <Count v={r.machineCap} f={NOUNS.hour} />, <Count v={outcome.ot.machineHours} f={NOUNS.hour} />, <Count v={r.machineCap + outcome.ot.machineHours} f={NOUNS.hour} />],
                      ['ساعات العمل', <Count v={r.laborCap} f={NOUNS.hour} />, <Count v={outcome.ot.laborHours} f={NOUNS.hour} />, <Count v={r.laborCap + outcome.ot.laborHours} f={NOUNS.hour} />],
                      ['عدد المكاتب', r.deskCap, p.weeks[1]?.shortDesks ?? 0, weeks[1]],
                    ]} />
                  </>
                )}
                {(alt === 'subcontract' || alt === 'shift') && (
                  <p className="lab-note">لا يذكر المقرر أرقامًا لهذا البديل؛ يعرض المختبر ميزته وأثره كما وردا في جدول البدائل فقط.</p>
                )}
                <p className="lab-note">في المحتوى: بما أن الطلب <strong>عاجل</strong>، قررت الإدارة استخدام <strong>الساعات الإضافية Overtime</strong>.</p>
              </div>
            )}
          </>
        )}
      </section>

      <section className="lab-panel" aria-labelledby="m2-cost">
        <h2 id="m2-cost">التكلفة والتمويل (بخطة الساعات الإضافية)</h2>
        <h3>تكلفة المواد الناقصة</h3>
        <Table head={['المكوّن', 'صافي الاحتياج', 'تكلفة الوحدة', 'التكلفة الإجمالية']}
          rows={[
            ...p.materials.rows.map((m) => [m.name, m.net, <Count v={m.unit} frac={m.unit % 1 ? 2 : 0} f={NOUNS.riyal} />, <Count v={m.total} f={NOUNS.riyal} />]),
            [<strong>إجمالي تكلفة المواد</strong>, '', '', <strong><Count v={p.materials.total} f={NOUNS.riyal} /></strong>],
          ]} />
        <h3>تكلفة الطاقة والعمل الإضافي</h3>
        <Table head={['المورد الإضافي', 'الكمية', 'تكلفة الساعة', 'التكلفة']}
          rows={[
            ['تشغيل الآلات الإضافي', <Count v={p.ot.machineHours} f={NOUNS.hour} />, <Count v={r.machineOtRate} f={NOUNS.riyal} />, <Count v={p.ot.machineCost} f={NOUNS.riyal} />],
            ['ساعات العمل الإضافية', <Count v={p.ot.laborHours} f={NOUNS.hour} />, <Count v={r.laborOtRate} f={NOUNS.riyal} />, <Count v={p.ot.laborCost} f={NOUNS.riyal} />],
            [<strong>إجمالي التكلفة الإضافية</strong>, '', '', <strong><Count v={p.ot.total} f={NOUNS.riyal} /></strong>],
          ]} />
        <div className="financing">
          <span>التمويل المطلوب للخطة المعدّلة</span>
          <Calc>{num(p.materials.total)} + {num(p.ot.total)} = {num(p.financing)}</Calc>
          <span>{countForm(p.financing, NOUNS.riyal).noun}</span>
        </div>
        <h3>مخرجات MRP II</h3>
        <Table head={['المخرج', 'القرار']} rows={[
          ['خطة شراء المواد', <>شراء المواد الناقصة بقيمة <Count v={p.materials.total} f={NOUNS.riyal} /></>],
          ['خطة الإنتاج', <>إنتاج <Count v={weeks[0]} f={NOUNS.desk} /> في الأسبوع الأول و<Count v={weeks[1]} f={NOUNS.desk} /> في الثاني</>],
          ['خطة الطاقة', <>إضافة <Count v={p.ot.machineHours} f={NOUNS.hour} /> تشغيل للآلات</>],
          ['خطة العمالة', <>إضافة <Count v={p.ot.laborHours} f={NOUNS.hour} /> عمل</>],
          ['خطة التكلفة', <>اعتماد <Count v={p.ot.total} f={NOUNS.riyal} /> تكلفة إضافية</>],
          ['الخطة المالية', <>توفير <Count v={p.financing} f={NOUNS.riyal} /></>],
          ['موعد التسليم', 'يمكن الالتزام بموعد العميل'],
        ]} />
      </section>
    </div>
  );
}
