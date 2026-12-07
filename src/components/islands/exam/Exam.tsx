import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Check, CircleCheck, CircleX, Clock, Eye, Flag, ListChecks, Play, RotateCcw, Timer, Trophy,
} from 'lucide-react';
import { InlineView } from '../InlineView';
import MatchQuestion from './MatchQuestion';
import { parseInline } from '../../../lib/parser/inline';
import { PART_LABEL, SET_LABEL, type ExamSet, type PublicQuestion, type Ref } from '../../../lib/exam-types';
import type { Key } from '../../../lib/exam-key';
import { fetchKey } from '../../../lib/key-file';
import { shownLetter, shuffle } from '../../../lib/exam-shuffle';
import { update } from '../../../lib/progress';
import { CHAPTER_NAME, NOUNS, formatCount } from '../../../lib/arabic';

type Part = PublicQuestion['part'];
type Mode = 'practice' | 'simulation';
type Answer = string | boolean | Record<string, string>;
const PARTS: Part[] = ['mcq', 'tf', 'match', 'scenario', 'analysis'];
const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
const SETS: (ExamSet | 0)[] = [1, 2, 0];
/** Scores may be fractional (weighted rubric points such as 1.5); show at most one decimal. */
const fmt = (n: number) => String(Math.round(n * 10) / 10);

type PartTitles = Partial<Record<PublicQuestion['part'], string>>;
interface Props { questions: PublicQuestion[]; sections: Record<string, string>; base: string; partTitles?: Partial<Record<ExamSet, PartTitles>> }

const chapterOf = (r: Ref) => r.section.split('.')[0];

/* ---------- scoring ---------- */
/** One scored point; `w` is its weight (rubric points of chapters 4–6 may weigh 0.5, 1.5, 2 or 3). */
interface Point { ok: boolean; ref: Ref; w: number }
function points(q: PublicQuestion, k: Key, a: Answer | undefined, rubric: boolean[] | undefined): Point[] {
  switch (k.part) {
    case 'mcq': return [{ ok: a === k.correct, ref: k.ref, w: 1 }];
    case 'tf': return [{ ok: a === k.correct, ref: k.ref, w: 1 }];
    case 'match': {
      const v = (a as Record<string, string>) ?? {};
      return Object.entries(k.pairs).map(([n, l]) => ({ ok: v[n] === l, ref: k.refs[n], w: 1 }));
    }
    default: return k.rubric.map((r, i) => ({ ok: Boolean(rubric?.[i]), ref: r.ref, w: r.w ?? 1 }));
  }
}

export default function Exam({ questions, sections, base, partTitles = {} }: Props) {
  const [phase, setPhase] = useState<'setup' | 'running' | 'results'>('setup');
  const [mode, setMode] = useState<Mode>('practice');
  const [set, setSet] = useState<ExamSet | 0>(0);
  const inSet = (q: PublicQuestion) => !set || q.set === set;
  const [parts, setParts] = useState<Set<Part>>(new Set(PARTS));
  const [doShuffle, setDoShuffle] = useState(true);
  const [minutes, setMinutes] = useState(60);
  const [order, setOrder] = useState<string[]>([]);
  const [optOrder, setOptOrder] = useState<Record<string, string[]>>({});
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [rubric, setRubric] = useState<Record<string, boolean[]>>({});
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [keys, setKeys] = useState<Record<string, Key>>({});
  const pending = useRef(new Set<string>());
  const [attemptAt, setAttemptAt] = useState<number | null>(null);
  const headRef = useRef<HTMLHeadingElement>(null);

  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const current = byId.get(order[idx]);

  const start = () => {
    const picked = questions.filter((q) => parts.has(q.part) && inSet(q));
    const grouped = PARTS.flatMap((p) => {
      const qs = picked.filter((q) => q.part === p);
      return doShuffle ? shuffle(qs) : qs;
    });
    setOrder(grouped.map((q) => q.id));
    setOptOrder(Object.fromEntries(picked.filter((q) => q.part === 'mcq').map((q) => {
      const letters = (q as Extract<PublicQuestion, { part: 'mcq' }>).options.map((o) => o.letter);
      return [q.id, doShuffle ? shuffle(letters) : letters];
    })));
    setAnswers({}); setChecked(new Set()); setRevealed(new Set()); setRubric({}); setFlags(new Set());
    setIdx(0);
    setAttemptAt(null);
    setDeadline(mode === 'simulation' ? Date.now() + minutes * 60_000 : null);
    setPhase('running');
  };

  /* ---------- answer key: one file per question, fetched only when needed ---------- */
  useEffect(() => {
    const need = new Set<string>([...checked, ...revealed]);
    if (phase === 'results') order.forEach((id) => need.add(id));
    const missing = [...need].filter((id) => !keys[id] && !pending.current.has(id));
    if (!missing.length) return;
    missing.forEach((id) => pending.current.add(id));
    Promise.all(missing.map(async (id) => [id, await fetchKey(id, base)] as const))
      .then((got) => setKeys((k) => ({ ...k, ...Object.fromEntries(got) })))
      .catch(() => missing.forEach((id) => pending.current.delete(id)));
  }, [checked, revealed, phase, order, keys, base]);

  /* ---------- timer ---------- */
  useEffect(() => {
    if (phase !== 'running' || !deadline) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase, deadline]);
  const remaining = deadline ? Math.max(0, deadline - now) : 0;
  useEffect(() => { if (phase === 'running' && deadline && remaining === 0) finish(); }); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { headRef.current?.focus(); }, [idx, phase]);

  /* ---------- results ---------- */
  const result = useMemo(() => {
    if (!order.length || order.some((id) => !keys[id])) return null;
    const byPart: Record<string, [number, number]> = {};
    const byChapter: Record<string, [number, number]> = {};
    const weak = new Map<string, number>();
    let score = 0;
    let max = 0;
    for (const id of order) {
      const q = byId.get(id)!;
      for (const p of points(q, keys[id], answers[id], rubric[id])) {
        byPart[q.part] ??= [0, 0];
        byPart[q.part][1] += p.w;
        const ch = chapterOf(p.ref);
        byChapter[ch] ??= [0, 0];
        byChapter[ch][1] += p.w;
        max += p.w;
        if (p.ok) { score += p.w; byPart[q.part][0] += p.w; byChapter[ch][0] += p.w; }
        else weak.set(p.ref.section, (weak.get(p.ref.section) ?? 0) + p.w);
      }
    }
    const topics = [...weak.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en', { numeric: true }));
    return { score, max, byPart, byChapter, topics };
  }, [keys, order, byId, answers, rubric]);

  // keep the saved attempt in sync (rubric self-assessment can change after finishing)
  useEffect(() => {
    if (phase !== 'results' || !result || !attemptAt) return;
    update((p) => {
      const entry = { at: attemptAt, mode, score: result.score, max: result.max, byPart: result.byPart, byChapter: result.byChapter, topics: result.topics };
      const i = p.exams.findIndex((e) => e.at === attemptAt);
      if (i === -1) p.exams.push(entry); else p.exams[i] = entry;
    });
  }, [phase, result, attemptAt, mode]);

  function finish() {
    setDeadline(null);
    setAttemptAt(Date.now());
    setPhase('results');
    window.scrollTo({ top: 0 });
  }

  /* ---------- answering ---------- */
  const answer = (id: string, a: Answer, lock = false) => {
    if (checked.has(id)) return;
    setAnswers((x) => ({ ...x, [id]: a }));
    if (mode === 'practice' && lock) setChecked((s) => new Set(s).add(id));
  };
  const isAnswered = (id: string) => {
    const q = byId.get(id)!;
    const a = answers[id];
    if (q.part === 'match') return a !== undefined && Object.keys(a as object).length === q.left.length;
    if (q.part === 'scenario' || q.part === 'analysis') return typeof a === 'string' && a.trim().length > 0;
    return a !== undefined;
  };
  const unanswered = order.filter((id) => !isAnswered(id)).length;

  /* ---------- views ---------- */
  const sectionLink = (r: Ref) => (
    <a className="ex-ref" href={`${base}/chapter/${chapterOf(r)}/#s-${r.section.replace('.', '-')}`}>
      <BookOpen {...icon} size={16} />راجع القسم <bdi dir="ltr">{r.section}</bdi>{sections[r.section] ? `: ${sections[r.section]}` : ''}
    </a>
  );

  // options keep their original letter internally (it is what the key uses); on screen they are
  // lettered by position, so a shuffled question still reads أ، ب، ج، د
  const orderOf = (q: Extract<PublicQuestion, { part: 'mcq' }>) => optOrder[q.id] ?? q.options.map((o) => o.letter);
  const shown = (q: Extract<PublicQuestion, { part: 'mcq' }>, l: string) => shownLetter(orderOf(q), l);

  const feedback = (q: PublicQuestion) => {
    const k = keys[q.id];
    if (!k) return null;
    const a = answers[q.id];
    if (k.part === 'mcq' && q.part === 'mcq') {
      const ok = a === k.correct;
      const wrong = orderOf(q).filter((l) => l !== k.correct && k.distractors[l]);
      return (
        <div className={`ex-fb ${ok ? 'is-ok' : 'is-bad'}`} role="status">
          <p className="ex-verdict">{ok ? <><CircleCheck {...icon} />إجابة صحيحة</> : <><CircleX {...icon} />إجابة خاطئة؛ الصحيحة: ({shown(q, k.correct)})</>}</p>
          <p><strong>لماذا ({shown(q, k.correct)}) صحيحة؟</strong> {k.why}</p>
          {!ok && typeof a === 'string' && <p><strong>لماذا ({shown(q, a)}) خاطئة؟</strong> {k.distractors[a]}</p>}
          <details className="ex-more"><summary>سبب خطأ كل خيار</summary>
            <ul>{wrong.map((l) => <li key={l}><strong>({shown(q, l)})</strong> {k.distractors[l]}</li>)}</ul>
          </details>
          <blockquote className="quote"><span className="quote-l">من المحتوى</span>{k.ref.quote}</blockquote>
          {sectionLink(k.ref)}
        </div>
      );
    }
    if (k.part === 'tf') {
      const ok = a === k.correct;
      return (
        <div className={`ex-fb ${ok ? 'is-ok' : 'is-bad'}`} role="status">
          <p className="ex-verdict">{ok ? <><CircleCheck {...icon} />إجابة صحيحة</> : <><CircleX {...icon} />إجابة خاطئة</>}: العبارة <strong>{k.correct ? 'صحيحة' : 'خاطئة'}</strong>.</p>
          <p>{k.why}</p>
          <blockquote className="quote"><span className="quote-l">من المحتوى</span>{k.ref.quote}</blockquote>
          {sectionLink(k.ref)}
        </div>
      );
    }
    if (k.part === 'match') {
      const v = (a as Record<string, string>) ?? {};
      const right = Object.entries(k.pairs).filter(([n, l]) => v[n] === l).length;
      return (
        <div className={`ex-fb ${right === Object.keys(k.pairs).length ? 'is-ok' : 'is-bad'}`} role="status">
          <p className="ex-verdict"><ListChecks {...icon} />{right} من {Object.keys(k.pairs).length} صحيحة</p>
          <ul className="ex-pairs">
            {Object.entries(k.pairs).map(([n, l]) => (
              <li key={n} className={v[n] === l ? 'ok' : 'bad'}>
                <strong>{n} ← {l}</strong>{v[n] !== l && <> (اخترت {v[n] ?? 'لا شيء'})</>} — {sectionLink(k.refs[n])}
              </li>
            ))}
          </ul>
        </div>
      );
    }
    return null;
  };

  const rubricView = (q: PublicQuestion) => {
    const k = keys[q.id];
    if (!k) return null;
    if (k.part !== 'scenario' && k.part !== 'analysis') return null;
    const ticks = rubric[q.id] ?? k.rubric.map(() => false);
    return (
      <div className="ex-fb is-model">
        <h4>نموذج إجابة</h4>
        <p><InlineView nodes={parseInline(k.model)} /></p>
        <h4>قائمة النقاط التي يجب أن تذكرها — قيّم نفسك</h4>
        <ul className="ex-rubric">
          {k.rubric.map((r, i) => (
            <li key={i}>
              <label>
                <input type="checkbox" checked={ticks[i]} onChange={(e) => {
                  const next = [...ticks];
                  next[i] = e.target.checked;
                  setRubric((x) => ({ ...x, [q.id]: next }));
                }} />
                <span>{r.point}{r.w !== undefined && r.w !== 1 && <> <span className="chip-n">({fmt(r.w)})</span></>}</span>
              </label>
              {sectionLink(r.ref)}
            </li>
          ))}
        </ul>
        <p className="lab-note">درجتك الذاتية: {fmt(k.rubric.reduce((a, r, i) => a + (ticks[i] ? r.w ?? 1 : 0), 0))} من {fmt(k.rubric.reduce((a, r) => a + (r.w ?? 1), 0))}</p>
      </div>
    );
  };

  const questionBody = (q: PublicQuestion, review: boolean) => {
    const locked = review || checked.has(q.id) || phase === 'results';
    const showFeedback = review || (mode === 'practice' && checked.has(q.id));
    const a = answers[q.id];
    switch (q.part) {
      case 'mcq': {
        const letters = orderOf(q);
        const k = showFeedback ? keys[q.id] ?? null : null;
        return (
          <>
            <div className="ex-opts" role="radiogroup" aria-labelledby={`qt-${q.id}`}>
              {letters.map((l) => {
                const o = q.options.find((x) => x.letter === l)!;
                const state = k && k.part === 'mcq' ? (l === k.correct ? 'is-correct' : a === l ? 'is-wrong' : '') : '';
                return (
                  <button key={l} type="button" role="radio" aria-checked={a === l} disabled={locked}
                    className={`ex-opt ${state}`} onClick={() => answer(q.id, l, true)}>
                    <span className="ex-letter">{shown(q, l)}</span><span><InlineView nodes={o.text} /></span>
                  </button>
                );
              })}
            </div>
            {showFeedback && feedback(q)}
          </>
        );
      }
      case 'tf': {
        const k = showFeedback ? keys[q.id] ?? null : null;
        return (
          <>
            <div className="ex-opts ex-tf" role="radiogroup" aria-labelledby={`qt-${q.id}`}>
              {[true, false].map((v) => {
                const state = k && k.part === 'tf' ? (v === k.correct ? 'is-correct' : a === v ? 'is-wrong' : '') : '';
                return (
                  <button key={String(v)} type="button" role="radio" aria-checked={a === v} disabled={locked}
                    className={`ex-opt ${state}`} onClick={() => answer(q.id, v, true)}>
                    {v ? <Check {...icon} /> : <CircleX {...icon} />}<span>{v ? 'صح' : 'خطأ'}</span>
                  </button>
                );
              })}
            </div>
            {showFeedback && feedback(q)}
          </>
        );
      }
      case 'match': {
        const v = (a as Record<string, string>) ?? {};
        const k = showFeedback ? keys[q.id] ?? null : null;
        return (
          <>
            <MatchQuestion q={q} value={v} onChange={(x) => answer(q.id, x)} locked={locked}
              correct={k && k.part === 'match' ? k.pairs : undefined} />
            {mode === 'practice' && !checked.has(q.id) && !review && (
              <button type="button" className="btn btn-primary" disabled={Object.keys(v).length < q.left.length}
                onClick={() => setChecked((s) => new Set(s).add(q.id))}>
                <Check {...icon} />تحقّق من التوصيل
              </button>
            )}
            {showFeedback && feedback(q)}
          </>
        );
      }
      default: {
        const text = (a as string) ?? '';
        const canReveal = mode === 'practice' || phase === 'results';
        const shown = revealed.has(q.id) || review;
        return (
          <>
            <label className="ex-write">
              <span>اكتب إجابتك أولًا</span>
              <textarea rows={6} value={text} readOnly={phase === 'results'}
                onChange={(e) => setAnswers((x) => ({ ...x, [q.id]: e.target.value }))} />
            </label>
            {canReveal && !shown && (
              <button type="button" className="btn btn-primary" disabled={text.trim().length < 10}
                onClick={() => setRevealed((s) => new Set(s).add(q.id))}>
                <Eye {...icon} />اكشف نموذج الإجابة وقائمة النقاط
              </button>
            )}
            {canReveal && !shown && text.trim().length < 10 && <p className="lab-note">اكتب إجابتك (10 أحرف على الأقل) قبل كشف النموذج.</p>}
            {!canReveal && <p className="lab-note">في وضع المحاكاة يظهر نموذج الإجابة بعد إنهاء الاختبار.</p>}
            {shown && rubricView(q)}
          </>
        );
      }
    }
  };

  /* ---------- setup ---------- */
  if (phase === 'setup') {
    const count = questions.filter((q) => parts.has(q.part) && inSet(q)).length;
    return (
      <section className="lab-panel ex-setup" aria-labelledby="ex-setup-t">
        <h2 id="ex-setup-t">إعداد الاختبار</h2>
        <fieldset className="ex-field">
          <legend>الفصول</legend>
          <div className="chips" role="radiogroup" aria-label="الفصول">
            {SETS.map((v) => (
              <button key={v} type="button" role="radio" className="chip" aria-checked={set === v} aria-pressed={set === v} onClick={() => setSet(v)}>
                {SET_LABEL[v]} <span className="chip-n">{questions.filter((q) => !v || q.set === v).length}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="ex-field">
          <legend>الوضع</legend>
          <div className="alt-grid" role="radiogroup" aria-label="الوضع">
            <button type="button" role="radio" aria-checked={mode === 'practice'} className="alt" onClick={() => setMode('practice')}>
              <span className="alt-t"><strong>تدريب</strong><br /><small>تصحيح فوري وشرح بعد كل إجابة.</small></span>
            </button>
            <button type="button" role="radio" aria-checked={mode === 'simulation'} className="alt" onClick={() => setMode('simulation')}>
              <span className="alt-t"><strong>محاكاة اختبار</strong><br /><small>مؤقّت، وتصحيح في النهاية فقط.</small></span>
            </button>
          </div>
        </fieldset>
        <fieldset className="ex-field">
          <legend>الأقسام</legend>
          <div className="chips">
            {PARTS.map((p) => (
              <button key={p} type="button" className="chip" aria-pressed={parts.has(p)}
                onClick={() => setParts((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; })}>
                {PART_LABEL[p]} <span className="chip-n">{questions.filter((q) => q.part === p && inSet(q)).length}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="ex-row">
          <label className="ex-check"><input type="checkbox" checked={doShuffle} onChange={(e) => setDoShuffle(e.target.checked)} />خلط ترتيب الأسئلة والخيارات</label>
          {mode === 'simulation' && (
            <label className="ex-check">المدة
              <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                {[30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{formatCount(m, NOUNS.minute)}</option>)}
              </select>
            </label>
          )}
        </div>
        <button type="button" className="btn btn-primary" onClick={start} disabled={count === 0}>
          <Play {...icon} />ابدأ ({formatCount(count, NOUNS.question)})
        </button>
      </section>
    );
  }

  /* ---------- results ---------- */
  if (phase === 'results' && !result) {
    return <p className="lab-note" role="status">جارٍ التصحيح…</p>;
  }
  if (phase === 'results' && result) {
    const pct = result.max ? Math.round((result.score / result.max) * 100) : 0;
    return (
      <div className="lab ex-results">
        <section className="lab-panel" aria-labelledby="ex-res-t">
          <h2 id="ex-res-t" tabIndex={-1} ref={headRef}><Trophy {...icon} size={22} /> النتيجة: {fmt(result.score)} من {fmt(result.max)} ({pct}%)</h2>
          <p className="lab-note">أسئلة السيناريو والتحليل تُحتسب بتقييمك الذاتي لقائمة النقاط أدناه؛ كل تأشيرة تحدّث الدرجة مباشرة.</p>
          <div className="ex-grids">
            <div>
              <h3>حسب القسم</h3>
              <ul className="ex-bars">
                {PARTS.filter((p) => result.byPart[p]).map((p) => {
                  const [s, m] = result.byPart[p];
                  return <li key={p}><span>{PART_LABEL[p]}</span><span className="meter"><span style={{ inlineSize: `${(s / m) * 100}%` }} /></span><b>{fmt(s)}/{fmt(m)}</b></li>;
                })}
              </ul>
            </div>
            <div>
              <h3>حسب الفصل</h3>
              <ul className="ex-bars">
                {Object.keys(result.byChapter).sort().map((c) => {
                  const [s, m] = result.byChapter[c];
                  return <li key={c}><span>{CHAPTER_NAME[Number(c)] ?? c}</span><span className="meter"><span style={{ inlineSize: `${(s / m) * 100}%` }} /></span><b>{fmt(s)}/{fmt(m)}</b></li>;
                })}
              </ul>
            </div>
          </div>
          {result.topics.length > 0 && (
            <>
              <h3>موضوعات تحتاج مراجعة</h3>
              <ul className="ex-topics">
                {result.topics.map(([sec, n]) => (
                  <li key={sec}>
                    <a href={`${base}/chapter/${sec.split('.')[0]}/#s-${sec.replace('.', '-')}`}>
                      <bdi dir="ltr" className="ex-sec">{sec}</bdi> {sections[sec]}
                    </a>
                    <span className="lab-note">{formatCount(n, NOUNS.point)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="lab-btns">
            <button type="button" className="btn btn-primary" onClick={() => setPhase('setup')}><RotateCcw {...icon} />اختبار جديد</button>
            <a className="btn" href={`${base}/progress/`}><Trophy {...icon} />نتائجي السابقة</a>
          </div>
        </section>
        <section className="lab-panel">
          <h2>مراجعة الإجابات</h2>
          <ol className="ex-review">
            {order.map((id, i) => {
              const q = byId.get(id)!;
              return (
                <li key={id} className="ex-q">
                  <p className="ex-kicker">{PART_LABEL[q.part]} · السؤال {q.part === 'match' ? `(${(q as Extract<PublicQuestion, { part: 'match' }>).group})` : q.n} · {i + 1}/{order.length}</p>
                  <h3 className="ex-qt" id={`qt-${q.id}`}>{q.part === 'match' ? <InlineView nodes={q.title} /> : <InlineView nodes={q.text} />}</h3>
                  {questionBody(q, true)}
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    );
  }

  /* ---------- running ---------- */
  if (!current) return null;
  const partIndex = order.filter((id) => byId.get(id)!.part === current.part).indexOf(current.id) + 1;
  const partTotal = order.filter((id) => byId.get(id)!.part === current.part).length;
  const mm = Math.floor(remaining / 60000);
  const ss = Math.floor((remaining % 60000) / 1000);

  return (
    <div className="lab ex-run">
      <div className="ex-bar">
        <span className="pill">{mode === 'practice' ? 'وضع التدريب' : 'محاكاة اختبار'}</span>
        <span className="lab-note">{order.length - unanswered} من {order.length} مُجاب</span>
        {deadline && (
          <span className={`ex-timer${remaining < 5 * 60_000 ? ' is-low' : ''}`} role="timer" aria-live={remaining < 60_000 ? 'assertive' : 'off'}>
            <Timer {...icon} /><bdi dir="ltr">{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</bdi>
          </span>
        )}
        <button type="button" className="btn" onClick={() => {
          if (unanswered === 0 || window.confirm(`لم تُجب عن ${unanswered} من الأسئلة. هل تريد إنهاء الاختبار؟`)) finish();
        }}>
          <Flag {...icon} />إنهاء الاختبار
        </button>
      </div>

      <section className="lab-panel ex-q" aria-labelledby={`qt-${current.id}`}>
        <p className="ex-kicker">{partTitles[current.set]?.[current.part] ?? PART_LABEL[current.part]}{!set && <> · {SET_LABEL[current.set]}</>} · {partIndex} من {partTotal}</p>
        <h2 className="ex-qt" id={`qt-${current.id}`} tabIndex={-1} ref={headRef}>
          {current.part === 'match' ? <InlineView nodes={current.title} /> : <InlineView nodes={current.text} />}
        </h2>
        {questionBody(current, false)}
        <div className="ex-nav">
          <button type="button" className="btn" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}><ArrowRight {...icon} />السابق</button>
          <button type="button" className="btn" aria-pressed={flags.has(current.id)} onClick={() => setFlags((s) => { const n = new Set(s); if (n.has(current.id)) n.delete(current.id); else n.add(current.id); return n; })}>
            <Flag {...icon} />{flags.has(current.id) ? 'معلَّم للمراجعة' : 'علّمه للمراجعة'}
          </button>
          {idx < order.length - 1
            ? <button type="button" className="btn btn-primary" onClick={() => setIdx((i) => i + 1)}>التالي<ArrowLeft {...icon} /></button>
            : <button type="button" className="btn btn-primary" onClick={finish}><Flag {...icon} />أنهِ واعرض النتيجة</button>}
        </div>
      </section>

      <nav className="lab-panel ex-map" aria-label="خريطة الأسئلة">
        <h3><Clock {...icon} /> انتقل إلى سؤال</h3>
        {PARTS.filter((p) => order.some((id) => byId.get(id)!.part === p)).map((p) => (
          <div key={p} className="ex-map-part">
            <span className="lab-note">{PART_LABEL[p]}</span>
            <div className="ex-map-grid">
              {order.map((id, i) => byId.get(id)!.part === p && (
                <button key={id} type="button" onClick={() => setIdx(i)} aria-current={i === idx ? 'step' : undefined}
                  className={`ex-dot${isAnswered(id) ? ' is-done' : ''}${flags.has(id) ? ' is-flag' : ''}`}
                  aria-label={`السؤال ${i + 1}${isAnswered(id) ? '، مُجاب' : ''}${flags.has(id) ? '، معلَّم' : ''}`}>
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );
}
