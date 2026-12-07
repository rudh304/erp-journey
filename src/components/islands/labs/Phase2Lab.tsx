/**
 * The ten labs of chapters 4–6, one island chosen by slug. Each builds its tasks client-side from
 * src/lib/labs (so diagnosis functions stay functions) and runs them in the shared LabRunner.
 */
import { useState } from 'react';
import { Gauge, Info } from 'lucide-react';
import { LabRunner } from './kit';
import { selectionCase } from '../../../lib/labs/selection';
import { changeCase, outsourcingCase, tiersCase } from '../../../lib/labs/contract';
import { ARCH_FACTS, ARCH_LABEL, buildArchCase, chooseArchCase, integrationCase, loadEffect, type Arch } from '../../../lib/labs/architecture';
import { DEFAULT_LEVERS, DRIVERS, eaiCase, metricsCase, seasonCase, simulate, type DriverId, type Levers } from '../../../lib/labs/supply';
import type { LabCase } from '../../../lib/labs/tasks';

const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
const BUILDERS: Record<string, (seed: number) => LabCase> = {
  selection: selectionCase, change: changeCase, outsourcing: outsourcingCase, tiers: tiersCase,
  'build-arch': buildArchCase, 'choose-arch': chooseArchCase, integration: integrationCase,
  season: seasonCase, eai: eaiCase, metrics: metricsCase,
};

/** «زيادة الطلبات»: how each architecture copes as purchase requests grow (illustrative, 5.18). */
function LoadSlider() {
  const [load, setLoad] = useState(1);
  return (
    <section className="lab-panel" aria-labelledby="load-t">
      <div className="lab-head"><h3 id="load-t"><Gauge {...icon} /> زيادة الطلبات</h3><span className="badge">معلومة إضافية</span></div>
      <label className="kit-range">طلبات الشراء: ×{load}
        <input type="range" min={1} max={5} step={1} value={load} onChange={(e) => setLoad(Number(e.target.value))} aria-valuetext={`${load} أضعاف`} />
      </label>
      <ul className="ex-bars">
        {(Object.keys(ARCH_LABEL) as Arch[]).map((a) => {
          const e = loadEffect(a, load);
          return (
            <li key={a}>
              <span>{ARCH_LABEL[a]}</span>
              <span className="meter"><span style={{ inlineSize: `${Math.min(100, (e.slowdown / 5) * 100)}%` }} /></span>
              <b dir="ltr">×{e.slowdown.toFixed(1)}</b>
              <small className="kit-why">{e.note} المزايا: {ARCH_FACTS[a].pros}. العيوب: {ARCH_FACTS[a].cons}.</small>
            </li>
          );
        })}
      </ul>
      <p className="lab-note"><Info {...icon} size={14} /> الأرقام توضيحية لاتجاه الأثر، وليست قياسًا. المحتوى: «إذا زاد عدد طلبات الشراء وأصبح البطء في المعالجة، يمكن زيادة موارد طبقة التطبيقات تحديدًا عندما تكون منفصلة».</p>
    </section>
  );
}

/** The drivers simulator: balance efficiency (cost) and responsiveness (service) in the peak season. */
function DriversSim() {
  const [l, setL] = useState<Levers>(DEFAULT_LEVERS);
  const [last, setLast] = useState<DriverId | null>(null);
  const s = simulate(l);
  const goal = s.service >= 75 && s.cost <= 70;
  return (
    <section className="lab-panel" aria-labelledby="sim-t">
      <div className="lab-head"><h3 id="sim-t"><Gauge {...icon} /> محاكي المحركات الستة: الكفاءة أم الاستجابة؟</h3><span className="badge">حالة تدريبية</span></div>
      <p>ذروة موسم العودة إلى المدارس. الهدف التدريبي: مستوى خدمة 75 أو أكثر، بتكلفة لا تتجاوز 70.</p>
      <div className="kit-sim">
        {DRIVERS.map((d) => (
          <fieldset key={d.id} className="kit-lever">
            <legend><strong>{d.driver}</strong>: {d.label}</legend>
            <div className="kit-bins" role="radiogroup" aria-label={d.label}>
              {d.levels.map((lv, i) => (
                <button key={lv} type="button" role="radio" aria-checked={l[d.id] === i} className="kit-bin" onClick={() => { setL((x) => ({ ...x, [d.id]: i })); setLast(d.id); }}>{lv}</button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <ul className="ex-bars" aria-live="polite">
        <li><span>التكلفة (الكفاءة)</span><span className="meter"><span style={{ inlineSize: `${s.cost}%` }} /></span><b>{s.cost}</b></li>
        <li><span>مستوى الخدمة (الاستجابة)</span><span className="meter"><span style={{ inlineSize: `${s.service}%` }} /></span><b>{s.service}</b></li>
      </ul>
      {last && <p className="kit-why">{DRIVERS.find((d) => d.id === last)!.effect} <small>(القسم 6.6)</small></p>}
      <p className={`lab-result ${goal ? 'is-ok' : ''}`}>{goal
        ? 'توازن: خدمة مرتفعة بتكلفة مضبوطة. «يجب أن تهدف استراتيجية السلسلة إلى تحقيق توازن بين متطلبات العملاء المتزايدة وقدرات سلسلة الإمداد».'
        : 'تؤدي زيادة الكفاءة إلى انخفاض التكاليف، بينما تؤدي زيادة القدرة على الاستجابة إلى خدمة أفضل للعملاء. جرّب تركيبة أخرى.'}</p>
      <p className="lab-note"><Info {...icon} size={14} /> المنطق توضيحي: يُظهر اتجاه كل أثر كما يصفه القسم 6.6، لا تكاليف حقيقية.</p>
    </section>
  );
}

export default function Phase2Lab({ slug, base }: { slug: string; base: string }) {
  const build = BUILDERS[slug];
  if (!build) return null;
  return (
    <LabRunner slug={slug} build={build} base={base}>
      {slug === 'choose-arch' && <LoadSlider />}
      {slug === 'season' && <DriversSim />}
    </LabRunner>
  );
}
