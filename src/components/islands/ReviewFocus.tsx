import { useEffect, useState } from 'react';
import { BrainCircuit, ClipboardCheck, Layers, Target } from 'lucide-react';
import { empty, load, type Progress } from '../../lib/progress';
import { NOUNS, formatCount } from '../../lib/arabic';

export interface FocusItem { id: string; num: string; secId: string; chapter: number; q: string }
export interface FocusTerm { en: string; ar: string; section?: string; chapter: number }
interface Props { items: FocusItem[]; terms: FocusTerm[]; titles: Record<string, string>; base: string }

const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;

/** «ما يحتاج مراجعتك»: weak spots gathered from this learner's exams, self-tests and flashcards. */
export default function ReviewFocus({ items, terms, titles, base }: Props) {
  const [p, setP] = useState<Progress>(empty);
  useEffect(() => {
    const refresh = () => setP(load());
    refresh();
    addEventListener('progress-change', refresh);
    return () => removeEventListener('progress-change', refresh);
  }, []);
  const sec = (num: string) => `${base}/chapter/${num.split('.')[0]}/#s-${num.replace('.', '-')}`;

  // practice exam: missed points per section, summed over all attempts
  const examTopics = new Map<string, number>();
  for (const e of p.exams) for (const [s, n] of e.topics ?? []) examTopics.set(s, (examTopics.get(s) ?? 0) + n);
  const topSections = [...examTopics].sort((a, b) => b[1] - a[1]).slice(0, 12);
  const missed = items.filter((x) => p.selfMissed[x.id]);
  const review = terms.filter((t) => p.cards[t.en] === 'review');
  const nothing = !topSections.length && !missed.length && !review.length;

  if (nothing) {
    return (
      <div className="rf-empty">
        <p>لا شيء هنا بعد. حين تحلّ الاختبار التدريبي أو الاختبار الذاتي، أو تقيّم البطاقات، تجتمع في هذا المكان المواضيع التي تحتاج إلى مراجعتها أنت تحديدًا.</p>
        <div className="rf-actions">
          <a className="btn" href={`${base}/exam/`}><ClipboardCheck {...icon} />الاختبار التدريبي</a>
          <a className="btn" href={`${base}/selftest/`}><BrainCircuit {...icon} />الاختبار الذاتي</a>
          <a className="btn" href={`${base}/flashcards/`}><Layers {...icon} />البطاقات</a>
        </div>
      </div>
    );
  }

  return (
    <div className="rf">
      {topSections.length > 0 && (
        <section className="rf-group" aria-labelledby="rf-exam">
          <h3 id="rf-exam"><Target {...icon} />من الاختبار التدريبي: الأقسام التي أخطأت في أسئلتها</h3>
          <ul>
            {topSections.map(([s, n]) => (
              <li key={s}><a href={sec(s)}><bdi dir="ltr" className="rf-num">{s}</bdi>{titles[s]}</a><span className="rf-meta">{formatCount(n, NOUNS.point)}</span></li>
            ))}
          </ul>
        </section>
      )}
      {missed.length > 0 && (
        <section className="rf-group" aria-labelledby="rf-self">
          <h3 id="rf-self"><BrainCircuit {...icon} />من الاختبار الذاتي: أسئلة لم تعرفها بعد</h3>
          <ul>
            {missed.map((x) => (
              <li key={x.id}><a href={`${base}/chapter/${x.chapter}/#${x.secId}`}><bdi dir="ltr" className="rf-num">{x.num}</bdi>{x.q}</a></li>
            ))}
          </ul>
        </section>
      )}
      {review.length > 0 && (
        <section className="rf-group" aria-labelledby="rf-cards">
          <h3 id="rf-cards"><Layers {...icon} />من البطاقات: مصطلحات علّمتها «أراجعها»</h3>
          <ul className="rf-terms">
            {review.map((t) => (
              <li key={t.en}>
                <a href={t.section ? sec(t.section) : `${base}/glossary/`}><span className="term" dir="ltr" lang="en">{t.en}</span> {t.ar}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
