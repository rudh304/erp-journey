import { useMemo, useState } from 'react';
import { ArrowLeft, Info, RotateCcw } from 'lucide-react';
import { METHODS, QUESTIONS, type MethodId } from '../../../data/transition';

const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
const IDS: MethodId[] = ['phased', 'pilot', 'parallel', 'bigbang'];

export default function TransitionMatcher({ base }: { base: string }) {
  const [ans, setAns] = useState<Record<string, boolean>>({});
  const answered = Object.keys(ans).length;
  const complete = answered === QUESTIONS.length;

  const scores = useMemo(() => {
    const s: Record<MethodId, number> = { phased: 0, pilot: 0, parallel: 0, bigbang: 0 };
    for (const q of QUESTIONS) {
      if (!(q.id in ans)) continue;
      const delta = ans[q.id] ? q.yes : q.no;
      for (const [k, v] of Object.entries(delta)) s[k as MethodId] += v!;
    }
    return s;
  }, [ans]);

  const ranked = [...IDS].sort((a, b) => scores[b] - scores[a]);
  const best = ranked[0];
  // the content allows combining Pilot and Phased in one project
  const combo = (best === 'pilot' && scores.phased >= scores.pilot - 1) || (best === 'phased' && scores.pilot >= scores.phased - 1);
  const m = METHODS[best];

  return (
    <div className="lab">
      <section className="lab-panel">
        <h2>صف مؤسستك</h2>
        <ol className="qs">
          {QUESTIONS.map((q) => (
            <li key={q.id} className="q">
              <p id={`q-${q.id}`}>{q.text}</p>
              <div className="chips" role="radiogroup" aria-labelledby={`q-${q.id}`}>
                {[true, false].map((v) => (
                  <button key={String(v)} type="button" role="radio" className="chip" aria-checked={ans[q.id] === v} aria-pressed={ans[q.id] === v}
                    onClick={() => setAns((a) => ({ ...a, [q.id]: v }))}>
                    {v ? 'نعم' : 'لا'}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
        <div className="lab-btns">
          <button type="button" className="btn" onClick={() => setAns({})}><RotateCcw {...icon} />من جديد</button>
          <span className="lab-note">أجبت عن {answered} من {QUESTIONS.length}</span>
        </div>
      </section>

      {complete && (
        <section className="lab-panel result" aria-live="polite">
          <h2>الطريقة المقترحة: {m.ar} <span className="term" dir="ltr" lang="en">{m.en}</span>{combo && <> مع الجمع بين التجريبية والمرحلية</>}</h2>
          <p><strong>الفكرة:</strong> {m.idea}. <strong>مثال:</strong> {m.example}.</p>
          <blockquote className="quote"><span className="quote-l">نص المحاضرة (3.18)</span>{m.quote}</blockquote>
          {m.plus && <p><strong>ميزتها:</strong> {m.plus}</p>}
          {m.minus && <p><strong>التحدي الذي ستواجهه:</strong> {m.minus}</p>}
          {combo && <p className="lab-result is-ok">من المحتوى: في المرحلي نركز على تقسيم الانتقال إلى مراحل، وفي التجريبي على اختبار التطبيق في نطاق محدود قبل تعميمه، <strong>ويمكن أن نجمع الطريقتين في مشروع واحد</strong>.</p>}
          <h3>لماذا؟ إجاباتك مقابل المحتوى</h3>
          <ul>
            {QUESTIONS.map((q) => <li key={q.id}><strong>{ans[q.id] ? 'نعم' : 'لا'}</strong>: {q.text} <span className="lab-note">— {q.why}</span></li>)}
          </ul>
          <h3>ترتيب الطرق الأربع لحالتك</h3>
          <ol className="rank">
            {ranked.map((id) => (
              <li key={id}><span>{METHODS[id].ar} <span className="term" dir="ltr" lang="en">{METHODS[id].en}</span></span><span className="meter"><span style={{ inlineSize: `${Math.max(4, ((scores[id] + 8) / 16) * 100)}%` }} /></span></li>
            ))}
          </ol>
          <aside className="box" data-type="extra">
            <div className="box-head"><Info size={20} strokeWidth={1.75} aria-hidden /><span className="box-kind">معلومة إضافية — ليست من المحتوى المقرر</span></div>
            <div className="box-body"><p>الأسئلة وأوزان الترجيح أداة تعليمية لتطبيق ما ورد في القسم 3.18؛ المحتوى نفسه لا يضع قاعدة قرار رقمية. اعتمد في الاختبار على <strong>ميزات كل طريقة وتحدياتها</strong> كما وردت، لا على هذه الأوزان.</p></div>
          </aside>
          <a className="btn" href={`${base}/chapter/3/#s-3-18`}>راجع القسم 3.18<ArrowLeft {...icon} /></a>
        </section>
      )}
    </div>
  );
}
