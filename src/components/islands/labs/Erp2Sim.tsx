import { useState } from 'react';
import { AlertTriangle, ArrowLeft, Check, Factory, MessageSquareHeart, RotateCcw, Truck, User } from 'lucide-react';
import { CRM, CUSTOMER_STATUSES, LOGISTICS, SUPPLIER_OPTIONS, SUPPLIER_POS } from '../../../data/sims';
import { Calc, Table } from './ui';
import { NOUNS, formatCount } from '../../../lib/arabic';

const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
type Tab = 'supplier' | 'customer' | 'logistics' | 'crm';
const TABS: { id: Tab; label: string; en: string; Icon: typeof Factory }[] = [
  { id: 'supplier', label: 'بوابة الموردين', en: 'Supplier Portal', Icon: Factory },
  { id: 'customer', label: 'بوابة العملاء', en: 'Customer Portal', Icon: User },
  { id: 'logistics', label: 'شركة النقل', en: 'Logistics Integration', Icon: Truck },
  { id: 'crm', label: 'إدارة علاقات العملاء', en: 'CRM', Icon: MessageSquareHeart },
];

export default function Erp2Sim() {
  const [tab, setTab] = useState<Tab>('supplier');
  const [choice, setChoice] = useState<string | null>(null);
  const [stage, setStage] = useState(0);
  const [shipped, setShipped] = useState(false);
  const opt = SUPPLIER_OPTIONS.find((o) => o.id === choice);
  const primary = SUPPLIER_OPTIONS[0];

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    // RTL: ArrowLeft moves to the next tab
    const d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = TABS[(i + d + TABS.length) % TABS.length];
    setTab(next.id);
    document.getElementById(`t-${next.id}`)?.focus();
  };

  return (
    <div className="lab sim2">
      <div className="tabs" role="tablist" aria-label="أطراف المؤسسة الممتدة">
        {TABS.map((t, i) => (
          <button key={t.id} id={`t-${t.id}`} role="tab" type="button" aria-selected={tab === t.id} aria-controls={`p-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1} className="tab" onClick={() => setTab(t.id)} onKeyDown={(e) => onTabKey(e, i)}>
            <t.Icon {...icon} />{t.label}
          </button>
        ))}
      </div>

      {tab === 'supplier' && (
        <section className="lab-panel" role="tabpanel" id="p-supplier" aria-labelledby="t-supplier">
          <p>بدل إرسال أوامر الشراء بالبريد، يرسل ERP II الأوامر مباشرة إلى <strong>بوابة الموردين</strong> <span className="term" dir="ltr" lang="en">Supplier Portal</span>. يرى المورد أمر الشراء ويؤكد: الكمية، والسعر، وموعد التوريد، وحالة الشحن، ورقم الفاتورة.</p>
          <Table head={['أمر الشراء', 'المكوّن', 'الكمية', 'حالة المورد']}
            rows={SUPPLIER_POS.map((p) => [<bdi dir="ltr">{p.po}</bdi>, p.item, p.qty, p.po === 'PO-103' ? <strong className="bad">{p.status}</strong> : p.status])} />
          <div className="alert" role="alert">
            <AlertTriangle {...icon} />
            <div><strong>تنبيه تلقائي من ERP II:</strong> أبلغ مورد أجسام الأدراج أن التوريد سيستغرق <strong>8 أيام بدلًا من 6</strong>. التأخر قد يؤثر في إنتاج الأسبوع الثاني وموعد تسليم العميل.</div>
          </div>
          <h3>قارن الموردين المعتمدين، ثم اختر</h3>
          <div className="alt-grid" role="radiogroup" aria-label="اختر المورد">
            {SUPPLIER_OPTIONS.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={choice === o.id} className="alt" onClick={() => setChoice(o.id)}>
                <span className="alt-t"><strong>{o.name}</strong><br />{formatCount(o.days, NOUNS.day)} · {formatCount(o.unit, NOUNS.riyal)} للجسم<br /><small>{o.verdict}</small></span>
              </button>
            ))}
          </div>
          {opt && (
            <div className="alt-out" aria-live="polite">
              {opt.id === 'alternate' ? (
                <>
                  <p className="lab-result is-ok">اخترت ما اختارته الإدارة في المحتوى: <strong>المورد البديل</strong> لضمان وصول 30 جسم درج في الوقت المناسب.</p>
                  <div className="eq-stack">
                    <Calc>30 × 47 = 1,410</Calc>
                    <span>بدل التكلفة السابقة</span>
                    <Calc>30 × 45 = 1,350</Calc>
                  </div>
                  <p>تكلفة الحفاظ على موعد التسليم: <Calc>1,410 − 1,350 = 60</Calc> ريالًا إضافيًا. ويحدّث ERP II أمر الشراء والخطة المالية وتكلفة الإنتاج <strong>تلقائيًا</strong>.</p>
                </>
              ) : (
                <>
                  <p className="lab-result is-bad">البقاء مع المورد الأساسي يوفّر <Calc>30 × (47 − 45) = 60</Calc> ريالًا، لكن التوريد يستغرق {formatCount(primary.days, NOUNS.day)} بدل 6، وهذا <strong>قد يسبب تأخيرًا</strong> في إنتاج الأسبوع الثاني وموعد تسليم العميل.</p>
                  <p className="lab-note">في المحتوى اختارت الإدارة المورد البديل: 60 ريالًا مقابل الالتزام بموعد العميل.</p>
                </>
              )}
            </div>
          )}
        </section>
      )}

      {tab === 'customer' && (
        <section className="lab-panel" role="tabpanel" id="p-customer" aria-labelledby="t-customer">
          <p>يستخدم العميل <strong>بوابة العملاء</strong> <span className="term" dir="ltr" lang="en">Customer Portal</span> لمتابعة الطلب، ولا يحتاج إلى الاتصال بقسم المبيعات في كل مرة؛ لأن حالة الطلب <strong>تُحدَّث آليًا</strong>.</p>
          <ol className="stepper" aria-label="حالات الطلب السبع">
            {CUSTOMER_STATUSES.map((s, i) => (
              <li key={s.stage} className={i < stage ? 'is-done' : i === stage ? 'is-now' : ''} aria-current={i === stage ? 'step' : undefined}>
                <span className="st-dot">{i < stage ? <Check {...icon} size={14} /> : i + 1}</span>
                <span className="st-t"><strong>{s.status}</strong><small>{s.stage}</small></span>
              </li>
            ))}
          </ol>
          <div className="lab-btns">
            <button type="button" className="btn btn-primary" onClick={() => setStage((s) => Math.min(CUSTOMER_STATUSES.length - 1, s + 1))} disabled={stage >= CUSTOMER_STATUSES.length - 1}>
              تقدّم الطلب خطوة<ArrowLeft {...icon} />
            </button>
            <button type="button" className="btn" onClick={() => setStage(0)}><RotateCcw {...icon} />من البداية</button>
          </div>
          <p className="lab-note" aria-live="polite">ما يراه العميل الآن: <strong>{CUSTOMER_STATUSES[stage].status}</strong></p>
        </section>
      )}

      {tab === 'logistics' && (
        <section className="lab-panel" role="tabpanel" id="p-logistics" aria-labelledby="t-logistics">
          <p>عند اكتمال الإنتاج يرسل النظام طلب الشحن إلى شركة النقل (<strong>تكامل الخدمات اللوجستية</strong> <span className="term" dir="ltr" lang="en">Logistics Integration</span>). يمكن للمصنع والعميل متابعة الشحنة <strong>من خلال النظام نفسه</strong>.</p>
          <div className="exchange">
            <div className="ex-col"><h3><Factory {...icon} />يرسل المصنع إلكترونيًا</h3><ul>{LOGISTICS.sent.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <div className={`ex-arrow${shipped ? ' is-on' : ''}`} aria-hidden="true"><ArrowLeft size={28} strokeWidth={1.75} /></div>
            <div className="ex-col"><h3><Truck {...icon} />تعيد شركة النقل إلى النظام</h3>
              {shipped ? <ul>{LOGISTICS.returned.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="lab-note">بانتظار طلب الشحن…</p>}
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setShipped(true)} disabled={shipped}><Truck {...icon} />أرسل طلب الشحن</button>
        </section>
      )}

      {tab === 'crm' && (
        <section className="lab-panel" role="tabpanel" id="p-crm" aria-labelledby="t-crm">
          <p>بعد التسليم يرسل النظام <strong>استبانة رضا</strong> من خلال <strong>إدارة علاقات العملاء</strong> <span className="term" dir="ltr" lang="en">Customer Relationship Management (CRM)</span>. أفاد العميل بأن:</p>
          <ul>{CRM.feedback.map((x) => <li key={x}>{x}</li>)}</ul>
          <p>تصل هذه المعلومة إلى المبيعات والتخطيط، فتُستخدم في:</p>
          <ul className="crm-uses">{CRM.uses.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
