import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, Eye, Flag, Play, RotateCcw, Timer, Trophy, X } from 'lucide-react';
import { InlineView } from './InlineView';
import type { SelfItem } from '../../lib/selftest';
import { update } from '../../lib/progress';
import { CHAPTER_NAME, NOUNS, formatCount } from '../../lib/arabic';

type Mode = 'self' | 'simulation';
type Phase = 'setup' | 'run' | 'grade' | 'results';
const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
const CH = CHAPTER_NAME;
const KIND: Record<SelfItem['kind'], string> = { think: 'أسئلة تفكيرية', quick: 'أسئلة سريعة' };
const COUNTS = [10, 20, 40, 0]; // 0 = all

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
const Paras = ({ ps }: { ps: SelfItem['q'] }) => <>{ps.map((p, i) => <p key={i}><InlineView nodes={p} /></p>)}</>;

export default function SelfTest({ items, base }: { items: SelfItem[]; base: string }) {
  const [mode, setMode] = useState<Mode>('self');
  const allChapters = [...new Set(items.map((x) => x.chapter))].sort((a, b) => a - b);
  const [chapters, setChapters] = useState(new Set(allChapters));
  const [kinds, setKinds] = useState(new Set<SelfItem['kind']>(['think', 'quick']));
  const [count, setCount] = useState(20);
  const [doShuffle, setDoShuffle] = useState(true);
  const [phase, setPhase] = useState<Phase>('setup');
  const [order, setOrder] = useState<SelfItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [shown, setShown] = useState(false);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const headRef = useRef<HTMLHeadingElement>(null);

  const pool = items.filter((x) => chapters.has(x.chapter) && kinds.has(x.kind));
  const take = count === 0 ? pool.length : Math.min(count, pool.length);
  const defaultMinutes = Math.max(5, Math.ceil(take * 1.5));
  const [minutes, setMinutes] = useState<number | null>(null);
  const mins = minutes ?? defaultMinutes;

  useEffect(() => { headRef.current?.focus(); }, [phase, idx]);
  useEffect(() => {
    if (phase !== 'run' || !deadline) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase, deadline]);
  useEffect(() => { if (phase === 'run' && deadline && now >= deadline) setPhase('grade'); }, [now, deadline, phase]);

  const begin = (list: SelfItem[]) => {
    setOrder(list); setIdx(0); setAnswers({}); setMarks({}); setShown(false);
    setDeadline(mode === 'simulation' ? Date.now() + mins * 60_000 : null); setNow(Date.now());
    setPhase('run');
  };
  const start = () => { const list = doShuffle ? shuffle(pool) : pool; begin(list.slice(0, take)); };
  const finishResults = (m: Record<string, boolean>) => {
    const known = order.filter((x) => m[x.id]).length;
    update((p) => {
      p.selftests.push({ at: Date.now(), mode, known, total: order.length });
      for (const x of order) { if (m[x.id]) delete p.selfMissed[x.id]; else p.selfMissed[x.id] = Date.now(); }
    });
    setMarks(m); setPhase('results');
  };
  const secLink = (x: SelfItem) => `${base}/chapter/${x.chapter}/#${x.secId}`;
  const toggle = <T,>(set: Set<T>, v: T) => { const n = new Set(set); if (n.has(v)) n.delete(v); else n.add(v); return n; };

  /* ---------- setup ---------- */
  if (phase === 'setup') {
    return (
      <section className="lab-panel ex-setup" aria-labelledby="st-setup-t">
        <h2 id="st-setup-t" tabIndex={-1} ref={headRef}>إعداد الاختبار الذاتي</h2>
        <fieldset className="ex-field">
          <legend>الوضع</legend>
          <div className="alt-grid" role="radiogroup" aria-label="الوضع">
            <button type="button" role="radio" aria-checked={mode === 'self'} className="alt" onClick={() => setMode('self')}>
              <span className="alt-t"><strong>اختبار ذاتي</strong><br /><small>تكشف الجواب بعد كل سؤال، وتقيّم نفسك فورًا.</small></span>
            </button>
            <button type="button" role="radio" aria-checked={mode === 'simulation'} className="alt" onClick={() => setMode('simulation')}>
              <span className="alt-t"><strong>محاكاة اختبار</strong><br /><small>مؤقّت، تكتب إجاباتك، وتُكشف الأجوبة كلها في النهاية.</small></span>
            </button>
          </div>
        </fieldset>
        <fieldset className="ex-field">
          <legend>الفصول</legend>
          <div className="chips">
            {allChapters.map((c) => (
              <button key={c} type="button" className="chip" aria-pressed={chapters.has(c)} onClick={() => setChapters((s) => toggle(s, c))}>
                {CH[c]} <span className="chip-n">{items.filter((x) => x.chapter === c && kinds.has(x.kind)).length}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="ex-field">
          <legend>نوع الأسئلة</legend>
          <div className="chips">
            {(['think', 'quick'] as const).map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={kinds.has(k)} onClick={() => setKinds((s) => toggle(s, k))}>
                {KIND[k]} <span className="chip-n">{items.filter((x) => x.kind === k && chapters.has(x.chapter)).length}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="ex-row">
          <label className="ex-check">عدد الأسئلة
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {COUNTS.map((n) => <option key={n} value={n}>{n === 0 ? `الكل (${pool.length})` : n}</option>)}
            </select>
          </label>
          <label className="ex-check"><input type="checkbox" checked={doShuffle} onChange={(e) => setDoShuffle(e.target.checked)} />خلط ترتيب الأسئلة</label>
          {mode === 'simulation' && (
            <label className="ex-check">المدة
              <select value={mins} onChange={(e) => setMinutes(Number(e.target.value))}>
                {[...new Set([defaultMinutes, 10, 20, 30, 45, 60])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{formatCount(m, NOUNS.minute)}</option>)}
              </select>
            </label>
          )}
        </div>
        <button type="button" className="btn btn-primary" onClick={start} disabled={take === 0}>
          <Play {...icon} />ابدأ ({formatCount(take, NOUNS.question)})
        </button>
      </section>
    );
  }

  /* ---------- results ---------- */
  if (phase === 'results') {
    const known = order.filter((x) => marks[x.id]).length;
    const missed = order.filter((x) => !marks[x.id]);
    const pct = order.length ? Math.round((known / order.length) * 100) : 0;
    const chs = allChapters.filter((c) => order.some((x) => x.chapter === c));
    return (
      <div className="lab ex-results">
        <section className="lab-panel" aria-labelledby="st-res-t">
          <h2 id="st-res-t" tabIndex={-1} ref={headRef}><Trophy {...icon} size={22} /> عرفتَ {known} من {order.length} ({pct}%)</h2>
          <h3>حسب الفصل</h3>
          <ul className="ex-bars">
            {chs.map((c) => {
              const all = order.filter((x) => x.chapter === c); const k = all.filter((x) => marks[x.id]).length;
              return <li key={c}><span>{CH[c]}</span><span className="meter"><span style={{ inlineSize: `${(k / all.length) * 100}%` }} /></span><b>{k}/{all.length}</b></li>;
            })}
          </ul>
          {missed.length > 0 && (
            <>
              <h3>أسئلة تحتاج مراجعة</h3>
              <ul className="ex-topics">
                {missed.map((x) => (
                  <li key={x.id}>
                    <a href={secLink(x)}><bdi dir="ltr" className="ex-sec">{x.num}</bdi> {x.secTitle}</a>
                    <span className="lab-note"><InlineView nodes={x.q[0]} /></span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="ex-nav">
            {missed.length > 0 && <button type="button" className="btn btn-primary" onClick={() => begin(doShuffle ? shuffle(missed) : missed)}><RotateCcw {...icon} />أعد ما لم أعرفه ({formatCount(missed.length, NOUNS.question)})</button>}
            <button type="button" className="btn" onClick={() => setPhase('setup')}><Play {...icon} />اختبار جديد</button>
          </div>
        </section>
      </div>
    );
  }

  /* ---------- grading (after a simulation) ---------- */
  if (phase === 'grade') {
    const marked = order.filter((x) => x.id in marks).length;
    return (
      <div className="lab">
        <section className="lab-panel" aria-labelledby="st-grade-t">
          <h2 id="st-grade-t" tabIndex={-1} ref={headRef}><Eye {...icon} size={22} /> قارن إجاباتك بالجواب النموذجي</h2>
          <p className="lab-note">لكل سؤال: هل كان جوابك يحمل الفكرة نفسها؟ اختر «عرفته» أو «لم أعرفه». ما لا تقيّمه يُحتسب «لم أعرفه».</p>
          <ol className="st-grade">
            {order.map((x, i) => (
              <li key={x.id}>
                <p className="ex-kicker">السؤال {i + 1} · {CH[x.chapter]}</p>
                <p className="st-sec">القسم <bdi dir="ltr">{x.num}</bdi>: {x.secTitle}</p>
                <div className="ex-qt"><Paras ps={x.q} /></div>
                <div className="st-compare">
                  <div className="st-mine"><span>جوابك</span>{answers[x.id]?.trim() ? <p>{answers[x.id]}</p> : <p className="lab-note">لم تكتب جوابًا.</p>}</div>
                  <div className="ex-fb is-model"><span>الجواب من المحتوى</span><Paras ps={x.a} /><a className="ex-ref" href={secLink(x)}>راجع القسم <bdi dir="ltr">{x.num}</bdi><ArrowLeft {...icon} size={16} /></a></div>
                </div>
                <div className="st-marks" role="radiogroup" aria-label={`تقييم السؤال ${i + 1}`}>
                  <button type="button" role="radio" aria-checked={marks[x.id] === true} className="btn st-yes" onClick={() => setMarks((m) => ({ ...m, [x.id]: true }))}><Check {...icon} />عرفته</button>
                  <button type="button" role="radio" aria-checked={marks[x.id] === false} className="btn st-no" onClick={() => setMarks((m) => ({ ...m, [x.id]: false }))}><X {...icon} />لم أعرفه</button>
                </div>
              </li>
            ))}
          </ol>
          <div className="ex-nav">
            <span className="lab-note">قيّمتَ {marked} من {order.length}</span>
            <button type="button" className="btn btn-primary" onClick={() => finishResults(marks)}><Trophy {...icon} />احسب النتيجة</button>
          </div>
        </section>
      </div>
    );
  }

  /* ---------- run ---------- */
  const x = order[idx];
  const last = idx === order.length - 1;
  const remaining = deadline ? Math.max(0, deadline - now) : 0;
  const mm = Math.floor(remaining / 60_000), ss = Math.floor((remaining % 60_000) / 1000);
  const answered = order.filter((y) => answers[y.id]?.trim()).length;
  const next = () => { setShown(false); setIdx((i) => i + 1); };
  const markSelf = (ok: boolean) => {
    const m = { ...marks, [x.id]: ok };
    if (last) finishResults(m); else { setMarks(m); next(); }
  };

  return (
    <div className="lab ex-run">
      <div className="ex-bar">
        <span className="pill">{mode === 'self' ? 'اختبار ذاتي' : 'محاكاة اختبار'}</span>
        <span className="lab-note">السؤال {idx + 1} من {order.length}</span>
        {deadline && (
          <span className={`ex-timer${remaining < 2 * 60_000 ? ' is-low' : ''}`} role="timer" aria-live={remaining < 60_000 ? 'assertive' : 'off'}>
            <Timer {...icon} /><bdi dir="ltr">{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</bdi>
          </span>
        )}
        {mode === 'simulation' && (
          <button type="button" className="btn" onClick={() => {
            if (answered === order.length || window.confirm(`لم تكتب جوابًا لـ ${order.length - answered} من الأسئلة. هل تريد الإنهاء والتصحيح؟`)) setPhase('grade');
          }}><Flag {...icon} />إنهاء وتصحيح</button>
        )}
      </div>

      <section className="lab-panel ex-q" aria-labelledby={`st-q-${x.id}`}>
        <p className="ex-kicker">{KIND[x.kind]} · {CH[x.chapter]}</p>
        <p className="st-sec">القسم <bdi dir="ltr">{x.num}</bdi>: {x.secTitle}</p>
        <h2 className="ex-qt" id={`st-q-${x.id}`} tabIndex={-1} ref={headRef}><Paras ps={x.q} /></h2>
        <label className="ex-write">
          <span>{mode === 'self' ? 'اكتب توقّعك قبل الكشف (اختياري)' : 'اكتب جوابك'}</span>
          <textarea rows={3} value={answers[x.id] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [x.id]: e.target.value }))} />
        </label>

        {mode === 'self' ? (
          !shown ? (
            <button type="button" className="btn btn-primary" onClick={() => setShown(true)}><Eye {...icon} />اكشف الجواب</button>
          ) : (
            <>
              <div className="ex-fb is-model" role="status">
                <span className="st-label">الجواب من المحتوى</span>
                <Paras ps={x.a} />
                <a className="ex-ref" href={secLink(x)}>راجع القسم <bdi dir="ltr">{x.num}</bdi> {x.secTitle}<ArrowLeft {...icon} size={16} /></a>
              </div>
              <div className="st-marks">
                <span className="lab-note">هل عرفته؟</span>
                <button type="button" className="btn st-yes" onClick={() => markSelf(true)}><Check {...icon} />عرفته</button>
                <button type="button" className="btn st-no" onClick={() => markSelf(false)}><X {...icon} />لم أعرفه</button>
              </div>
            </>
          )
        ) : (
          <div className="ex-nav">
            <button type="button" className="btn" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}><ArrowRight {...icon} />السابق</button>
            {!last
              ? <button type="button" className="btn btn-primary" onClick={() => setIdx((i) => i + 1)}>التالي<ArrowLeft {...icon} /></button>
              : <button type="button" className="btn btn-primary" onClick={() => setPhase('grade')}><Flag {...icon} />أنهِ وصحّح</button>}
          </div>
        )}
      </section>

      {mode === 'simulation' && (
        <nav className="lab-panel ex-map" aria-label="خريطة الأسئلة">
          <h3><Clock {...icon} /> انتقل إلى سؤال</h3>
          <div className="ex-map-grid">
            {order.map((y, i) => (
              <button key={y.id} type="button" onClick={() => setIdx(i)} aria-current={i === idx ? 'step' : undefined}
                className={`ex-dot${answers[y.id]?.trim() ? ' is-done' : ''}`} aria-label={`السؤال ${i + 1}${answers[y.id]?.trim() ? '، مُجاب' : ''}`}>
                {i + 1}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
