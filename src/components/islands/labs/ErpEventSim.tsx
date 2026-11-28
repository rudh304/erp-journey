import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, CircleCheck, Cog, Database, Files, Handshake, Receipt, ShoppingCart, Split, StepForward,
  Truck, Users, Wallet, Warehouse, type LucideIcon,
} from 'lucide-react';
import { ERP_EVENT, ORDER } from '../../../data/sims';
import { Calc } from './ui';

const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
const ICONS: Record<string, LucideIcon> = { Cog, Database, Files, Handshake, Receipt, ShoppingCart, Truck, Users, Wallet, Warehouse };
const Ico = ({ name, size = 22 }: { name: string; size?: number }) => {
  const C = ICONS[name];
  return <C size={size} strokeWidth={1.75} aria-hidden />;
};
const Icons = { ArrowLeft, CircleCheck, Split, StepForward };

type Mode = 'erp' | 'silo';

export default function ErpEventSim() {
  const [mode, setMode] = useState<Mode>('erp');
  const [lit, setLit] = useState(0); // number of departments reached
  const [running, setRunning] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => () => clearInterval(timer.current), []);

  const start = (m: Mode) => {
    clearInterval(timer.current);
    setMode(m);
    setLit(0);
    setRunning(true);
    if (reduce) { setLit(ERP_EVENT.length); setRunning(false); return; }
    let n = 0;
    timer.current = window.setInterval(() => {
      n += 1;
      setLit(n);
      if (n >= ERP_EVENT.length) { clearInterval(timer.current); setRunning(false); }
    }, m === 'erp' ? 650 : 1300);
  };
  const step = () => { clearInterval(timer.current); setRunning(false); setLit((n) => Math.min(ERP_EVENT.length, n + 1)); };

  const done = lit >= ERP_EVENT.length;

  return (
    <div className="lab sim">
      <section className="lab-panel order-card" aria-label="أمر البيع">
        <div className="order-head">
          <span className="order-no"><Ico name="Receipt" /> أمر بيع <bdi dir="ltr">{ORDER.no}</bdi></span>
          <span className={`pill ${lit > 0 ? (mode === 'erp' ? 'is-ok' : 'is-bad') : ''}`}>{lit === 0 ? 'بانتظار الاعتماد' : mode === 'erp' ? 'معتمد في ERP' : 'مُرسل يدويًا'}</span>
        </div>
        <dl className="order-facts">
          <div><dt>العميل</dt><dd>{ORDER.customer}</dd></div>
          <div><dt>المنتج</dt><dd>{ORDER.product}</dd></div>
          <div><dt>القيمة</dt><dd><Calc>{ORDER.qty} × 850 = 21,250</Calc> ريالًا</dd></div>
          <div><dt>التسليم</dt><dd>{ORDER.due}</dd></div>
        </dl>
        <div className="lab-btns">
          <button type="button" className="btn btn-primary" onClick={() => start('erp')} disabled={running}>
            <Icons.CircleCheck {...icon} />اعتماد أمر البيع في ERP
          </button>
          <button type="button" className="btn" onClick={() => start('silo')} disabled={running}>
            <Icons.Split {...icon} />الحدث نفسه في بيئة الصوامع
          </button>
          <button type="button" className="btn" onClick={step} disabled={done}>
            <Icons.StepForward {...icon} style={{ transform: 'scaleX(-1)' }} />خطوة بخطوة
          </button>
        </div>
      </section>

      <div className={`flow flow-${mode}`}>
        <div className="flow-hub" aria-hidden="true">
          <Ico name={mode === 'erp' ? 'Database' : 'Files'} size={28} />
          <span>{mode === 'erp' ? 'قاعدة بيانات مشتركة' : 'ملفات وأنظمة منفصلة'}</span>
        </div>
        <ol className="depts" aria-live="polite">
          {ERP_EVENT.map((d, i) => {
            const on = i < lit;
            return (
              <li key={d.id} className={`dept${on ? ' is-on' : ''}`} aria-current={i === lit - 1 ? 'step' : undefined}>
                <div className="dept-head">
                  <span className="dept-ic"><Ico name={d.icon} /></span>
                  <span className="dept-name">{d.dept} <span className="term" dir="ltr" lang="en">{d.en}</span></span>
                  <span className="dept-state">{on ? (mode === 'erp' ? 'تحدّث تلقائيًا' : d.siloIssue) : '—'}</span>
                </div>
                {on && (
                  mode === 'erp'
                    ? <ul className="dept-body">{d.erp.map((t, j) => <li key={j}>{t}</li>)}</ul>
                    : <p className="dept-body silo">{d.silo}</p>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {done && (
        <section className="lab-panel" aria-live="polite">
          {mode === 'erp' ? (
            <p className="lab-result is-ok">
              <strong>نتيجة تطبيق ERP:</strong> قاعدة بيانات داخلية مشتركة • تدفق آلي للمعلومات بين الأقسام • تحديث فوري للمخزون • ربط بين الطلب والإنتاج والمشتريات والمالية • قدرة على متابعة الطلب من تسجيله حتى تسليمه. <strong>لكن التكامل ما زال يتركز داخل المصنع</strong> (وهذا ما يحلّه ERP II).
            </p>
          ) : (
            <>
              <p className="lab-result is-bad">
                <span className="badge" style={{ marginInlineEnd: 8 }}>من وحي الحكاية</span>
                الحدث نفسه مرّ بسبعة أقسام، وأُعيد إدخاله في كل مرة. هذه هي النتائج الشائعة للصوامع الوظيفية كما وردت في القسم 1.8: <strong>تكرار البيانات، وتأخر التحديث، وتعارض الأرقام، وصعوبة تتبع المسؤولية، وظهور اختناقات تؤثر في العملية كاملة</strong>.
              </p>
              <button type="button" className="btn btn-primary" onClick={() => start('erp')}>قارنه بـ ERP<Icons.ArrowLeft {...icon} /></button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
