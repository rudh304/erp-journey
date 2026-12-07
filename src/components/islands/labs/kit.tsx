/**
 * The shared lab framework UI (chapters 4–6). Every task runs the same cycle:
 * the learner answers first → «تحقّق» checks each item → each mistake shows its diagnosis and the
 * section to review → three hint levels, each costing one point → «أعد المحاولة».
 * Logic lives in src/lib/labs/tasks.ts (tested by Vitest); this file only renders it.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, BookOpen, Check, CircleCheck, CircleX, Lightbulb, RotateCcw, Shuffle, Trophy } from 'lucide-react';
import { parseNum } from './ui';
import { update } from '../../../lib/progress';
import {
  checkChoice, checkClassify, checkNumbers, checkOrder, fmtNum, rng, shuffled, taskMax, taskScore,
  type ChecklistTask, type ChoiceTask, type ClassifyTask, type ItemResult, type LabCase, type NumberTask, type OrderTask, type Task,
} from '../../../lib/labs/tasks';

const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
const secHref = (base: string, s: string) => `${base}/chapter/${s.split('.')[0]}/#s-${s.replace('.', '-')}`;

function Diag({ r, base }: { r?: ItemResult; base: string }) {
  if (!r || r.ok || !r.diagnosis) return null;
  return (
    <p className="kit-diag">
      <span>{r.diagnosis.msg}</span>{' '}
      <a href={secHref(base, r.diagnosis.section)}><BookOpen {...icon} size={14} />راجع القسم <bdi dir="ltr">{r.diagnosis.section}</bdi></a>
    </p>
  );
}

function Mark({ r }: { r?: ItemResult }) {
  if (!r) return null;
  return r.ok ? <CircleCheck {...icon} className="kit-ok" aria-label="صحيح" /> : <CircleX {...icon} className="kit-bad" aria-label="خطأ" />;
}

/* ---------- task bodies ---------- */
function ClassifyBody({ t, a, set, res, locked, base }: { t: ClassifyTask; a: Record<string, string>; set: (id: string, v: string) => void; res?: ItemResult[]; locked: boolean; base: string }) {
  return (
    <ul className="kit-items">
      {t.items.map((it) => {
        const r = res?.find((x) => x.id === it.id);
        return (
          <li key={it.id} className={r ? (r.ok ? 'is-ok' : 'is-bad') : ''}>
            <p className="kit-item-t"><Mark r={r} />{it.text}</p>
            <div className="kit-bins" role="radiogroup" aria-label={it.text}>
              {t.bins.map((b) => (
                <button key={b.id} type="button" role="radio" aria-checked={a[it.id] === b.id} disabled={locked} className="kit-bin" onClick={() => set(it.id, b.id)}>{b.label}</button>
              ))}
            </div>
            {r && r.ok && <p className="kit-why">{it.why}</p>}
            <Diag r={r} base={base} />
          </li>
        );
      })}
    </ul>
  );
}

function OrderBody({ t, order, setOrder, res, locked, base }: { t: OrderTask; order: string[]; setOrder: (o: string[]) => void; res?: ItemResult[]; locked: boolean; base: string }) {
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const o = [...order];
    [o[i], o[j]] = [o[j], o[i]];
    setOrder(o);
  };
  return (
    <ol className="kit-order">
      {order.map((id, i) => {
        const s = t.steps.find((x) => x.id === id)!;
        const r = res?.[i];
        return (
          <li key={id} className={r ? (r.ok ? 'is-ok' : 'is-bad') : ''}>
            <span className="kit-pos" aria-hidden="true">{i + 1}</span>
            <span className="kit-step"><Mark r={r} />{s.text}</span>
            {!locked && (
              <span className="kit-moves">
                <button type="button" className="btn icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`انقل «${s.text}» إلى الأعلى`}><ArrowUp {...icon} /></button>
                <button type="button" className="btn icon-btn" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={`انقل «${s.text}» إلى الأسفل`}><ArrowDown {...icon} /></button>
              </span>
            )}
            <Diag r={r} base={base} />
          </li>
        );
      })}
    </ol>
  );
}

function NumbersBody({ t, v, set, res, locked, base }: { t: NumberTask; v: Record<string, string>; set: (id: string, s: string) => void; res?: ItemResult[]; locked: boolean; base: string }) {
  return (
    <>
      <ul className="kit-facts">{t.facts.map((f, i) => <li key={i}>{f}</li>)}</ul>
      <div className="kit-fields">
        {t.fields.map((f) => {
          const r = res?.find((x) => x.id === f.id);
          return (
            <div key={f.id} className={`kit-field ${r ? (r.ok ? 'is-ok' : 'is-bad') : ''}`}>
              <label className="nf" htmlFor={`${t.id}-${f.id}`}>
                <span className="nf-l"><Mark r={r} />{f.label}</span>
                <span className="nf-box">
                  <input id={`${t.id}-${f.id}`} type="text" inputMode="decimal" dir="ltr" autoComplete="off" value={v[f.id] ?? ''} readOnly={locked}
                    onChange={(e) => set(f.id, e.target.value)} />
                  {f.suffix && <span className="nf-s">{f.suffix}</span>}
                </span>
              </label>
              {r?.ok && <p className="kit-why">صحيح: {fmtNum(f.answer)}{f.suffix ? ` ${f.suffix}` : ''}</p>}
              <Diag r={r} base={base} />
            </div>
          );
        })}
      </div>
    </>
  );
}

function ChoiceBody({ t, picked, setPicked, res, locked, base }: { t: ChoiceTask; picked: string[]; setPicked: (p: string[]) => void; res?: ItemResult[]; locked: boolean; base: string }) {
  return (
    <div className="kit-choices" role={t.multi ? 'group' : 'radiogroup'} aria-label={t.prompt}>
      {t.options.map((o) => {
        const on = picked.includes(o.id);
        const r = res?.find((x) => x.id === o.id);
        const state = res ? (o.correct ? 'is-correct' : on ? 'is-wrong' : '') : '';
        return (
          <div key={o.id}>
            <button type="button" role={t.multi ? 'checkbox' : 'radio'} aria-checked={on} disabled={locked} className={`ex-opt ${state}`}
              onClick={() => setPicked(t.multi ? (on ? picked.filter((x) => x !== o.id) : [...picked, o.id]) : [o.id])}>
              <span>{o.text}</span>
            </button>
            <Diag r={r} base={base} />
          </div>
        );
      })}
    </div>
  );
}

function ChecklistBody({ t, text, setText, ticks, setTicks, shown, setShown, base }: { t: ChecklistTask; text: string; setText: (s: string) => void; ticks: boolean[]; setTicks: (b: boolean[]) => void; shown: boolean; setShown: (b: boolean) => void; base: string }) {
  return (
    <>
      <label className="ex-write"><span>اكتب إجابتك أولًا</span><textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} /></label>
      {!shown ? (
        <button type="button" className="btn btn-primary" disabled={text.trim().length < 20} onClick={() => setShown(true)}><Check {...icon} />قيّم إجابتك بقائمة التحقق</button>
      ) : (
        <div className="ex-fb is-model">
          <h4>قائمة التحقق (من القسم <bdi dir="ltr">{t.section}</bdi>) — أشّر على ما ذكرته</h4>
          <ul className="ex-rubric">
            {t.points.map((p, i) => (
              <li key={i}><label><input type="checkbox" checked={ticks[i] ?? false} onChange={(e) => { const n = [...ticks]; n[i] = e.target.checked; setTicks(n); }} /><span>{p}</span></label></li>
            ))}
          </ul>
          <details className="ex-more"><summary>نموذج مقترح للتدريب</summary><p>{t.model}</p></details>
          <a className="ex-ref" href={secHref(base, t.section)}><BookOpen {...icon} size={16} />راجع القسم <bdi dir="ltr">{t.section}</bdi></a>
        </div>
      )}
    </>
  );
}

/* ---------- one task: answer → check → diagnose → hints ---------- */
export function TaskView({ task, seed, base, onDone }: { task: Task; seed: number; base: string; onDone: (score: number, max: number, mistakes: string[]) => void }) {
  const initialOrder = useMemo(() => (task.kind === 'order' ? shuffled(rng(seed * 7 + task.id.length), task.steps.map((s) => s.id)) : []), [task, seed]);
  const [a, setA] = useState<Record<string, string>>({});
  const [order, setOrder] = useState<string[]>(initialOrder);
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [ticks, setTicks] = useState<boolean[]>([]);
  const [shown, setShown] = useState(false);
  const [hints, setHints] = useState(0);
  const [res, setRes] = useState<ItemResult[] | undefined>();
  useEffect(() => { setA({}); setOrder(initialOrder); setPicked([]); setText(''); setTicks([]); setShown(false); setHints(0); setRes(undefined); }, [task, initialOrder]);

  const locked = !!res;
  const max = taskMax(task);
  const check = () => {
    let r: ItemResult[] = [];
    if (task.kind === 'classify') r = checkClassify(task, a);
    if (task.kind === 'order') r = checkOrder(task, order);
    if (task.kind === 'numbers') r = checkNumbers(task, Object.fromEntries(Object.entries(a).map(([k, s]) => [k, s.trim() ? parseNum(s) : undefined])));
    if (task.kind === 'choice') r = checkChoice(task, picked);
    setRes(r);
    onDone(taskScore(r, hints), max, r.filter((x) => !x.ok && x.diagnosis).map((x) => x.diagnosis!.section));
  };
  // the checklist is self-assessed: its score follows the ticks
  useEffect(() => { if (task.kind === 'checklist' && shown) onDone(Math.max(0, ticks.filter(Boolean).length - hints), max, []); }, [ticks, shown]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = task.kind === 'classify' ? task.items.every((it) => a[it.id])
    : task.kind === 'numbers' ? task.fields.every((f) => (a[f.id] ?? '').trim())
    : task.kind === 'choice' ? picked.length > 0 : true;

  return (
    <section className="lab-panel kit-task" aria-labelledby={`kt-${task.id}`}>
      <div className="lab-head"><h3 id={`kt-${task.id}`}>{task.title}</h3>{res && <span className="chip-n">{taskScore(res, hints)} / {max}</span>}</div>
      <p>{task.prompt}</p>
      {task.kind === 'classify' && <ClassifyBody t={task} a={a} set={(id, v) => setA((x) => ({ ...x, [id]: v }))} res={res} locked={locked} base={base} />}
      {task.kind === 'order' && <OrderBody t={task} order={order} setOrder={setOrder} res={res} locked={locked} base={base} />}
      {task.kind === 'numbers' && <NumbersBody t={task} v={a} set={(id, s) => setA((x) => ({ ...x, [id]: s }))} res={res} locked={locked} base={base} />}
      {task.kind === 'choice' && <ChoiceBody t={task} picked={picked} setPicked={setPicked} res={res} locked={locked} base={base} />}
      {task.kind === 'checklist' && <ChecklistBody t={task} text={text} setText={setText} ticks={ticks} setTicks={setTicks} shown={shown} setShown={setShown} base={base} />}
      {hints > 0 && (
        <ol className="kit-hints">{task.hints.slice(0, hints).map((h, i) => <li key={i}><Lightbulb {...icon} size={16} />{h}</li>)}</ol>
      )}
      <div className="lab-btns">
        {task.kind !== 'checklist' && !res && <button type="button" className="btn btn-primary" onClick={check} disabled={!ready}><Check {...icon} />تحقّق</button>}
        {!res && hints < 3 && <button type="button" className="btn" onClick={() => setHints((h) => h + 1)}><Lightbulb {...icon} />تلميح {hints + 1} من 3 (−1)</button>}
        {res && <button type="button" className="btn" onClick={() => { setRes(undefined); }}><RotateCcw {...icon} />أعد المحاولة</button>}
      </div>
    </section>
  );
}

/* ---------- a whole lab ---------- */
export function LabRunner({ slug, build, base, children }: { slug: string; build: (seed: number) => LabCase; base: string; children?: ReactNode }) {
  const [seed, setSeed] = useState(0);
  const lab = useMemo(() => build(seed), [build, seed]);
  const [scores, setScores] = useState<Record<string, [number, number]>>({});
  useEffect(() => setScores({}), [lab]);
  const done = Object.keys(scores).length === lab.tasks.length;
  const total = Object.values(scores).reduce((s, [v]) => s + v, 0);
  const max = lab.tasks.reduce((s, t) => s + taskMax(t), 0);

  const record = (id: string, score: number, m: number, mistakes: string[]) => {
    setScores((x) => {
      const next = { ...x, [id]: [score, m] as [number, number] };
      if (Object.keys(next).length === lab.tasks.length) {
        const sum = Object.values(next).reduce((s, [v]) => s + v, 0);
        update((p) => {
          p.labs ??= {};
          const prev = p.labs[slug];
          p.labs[slug] = { best: Math.max(prev?.best ?? 0, sum), max, attempts: (prev?.attempts ?? 0) + 1 };
        });
      }
      return next;
    });
    if (mistakes.length) update((p) => { p.mistakes ??= {}; for (const s of mistakes) p.mistakes[s] = (p.mistakes[s] ?? 0) + 1; });
  };

  return (
    <div className="lab kit">
      <section className="lab-panel">
        <div className="lab-head">
          <p className="kit-intro">{lab.intro}</p>
          {lab.generated && <span className="badge">حالة تدريبية</span>}
        </div>
        <div className="lab-btns">
          <button type="button" className="btn" onClick={() => setSeed(Math.floor(Math.random() * 1e6) + 1)}><Shuffle {...icon} />حالة جديدة</button>
          {seed !== 0 && <button type="button" className="btn" onClick={() => setSeed(0)}><RotateCcw {...icon} />الحالة الأصلية</button>}
        </div>
      </section>
      {children}
      {lab.tasks.map((t) => <TaskView key={`${seed}-${t.id}`} task={t} seed={seed} base={base} onDone={(s, m, mi) => record(t.id, s, m, mi)} />)}
      <section className="lab-panel" aria-live="polite">
        <p className={`lab-result ${done ? 'is-ok' : ''}`}><Trophy {...icon} />{done ? `أنهيت المختبر. النتيجة: ${total} / ${max}` : `المهام المنجزة: ${Object.keys(scores).length} / ${lab.tasks.length}. كل تلميح يُنقص نقطة.`}</p>
      </section>
    </div>
  );
}
