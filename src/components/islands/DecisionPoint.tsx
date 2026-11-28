import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Clapperboard, GitFork, RotateCcw, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { AvatarView } from './AvatarView';
import { InlineView } from './InlineView';
import { splitLtr } from '../../lib/parser/inline';
import { CHARACTERS } from '../../data/characters';
import type { Decision } from '../../data/decisions';
import { load, update } from '../../lib/progress';

const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
/** Story text with IDs, numbers and calculations isolated LTR, as in the course content. */
const T = ({ s }: { s: string }) => <InlineView nodes={splitLtr(s)} />;
const who = (id: string) => CHARACTERS.find((c) => c.id === id)!;
const VERDICT = {
  best: { label: 'أفضل خيار', Icon: Star, cls: 'is-best' },
  ok: { label: 'خيار ممكن بثمن', Icon: ThumbsUp, cls: 'is-ok' },
  weak: { label: 'خيار ضعيف', Icon: ThumbsDown, cls: 'is-weak' },
} as const;

function Line({ id, text }: { id: string; text: string }) {
  const c = who(id);
  return (
    <div className="chat" style={{ ['--who' as string]: c.color }}>
      <span className="chat-avatar"><AvatarView who={c} /></span>
      <div className="chat-main">
        <p className="chat-name"><b>{c.name}</b> · {c.role}</p>
        <div className="chat-bubble"><T s={text} /></div>
      </div>
    </div>
  );
}

export default function DecisionPoint({ d, base }: { d: Decision; base: string }) {
  const [pick, setPick] = useState<string | null>(null);
  const outRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setPick(load().decisions[d.id] ?? null); }, [d.id]);

  const choose = (id: string) => {
    setPick(id);
    update((p) => { p.decisions[d.id] = id; });
    requestAnimationFrame(() => outRef.current?.focus());
  };
  const o = d.options.find((x) => x.id === pick);
  const link = (section: string) => `${base}/chapter/${section.split('.')[0]}/#s-${section.replace('.', '-')}`;

  return (
    <section className="decision" aria-labelledby={`${d.id}-t`}>
      <div className="dec-head">
        <h3 id={`${d.id}-t`}><GitFork {...icon} size={22} />نقطة قرار: <T s={d.title} /></h3>
        <span className="badge" title="إضافة قصصية لترسيخ الفهم — ليست معلومة مقررة"><Clapperboard size={14} strokeWidth={1.75} aria-hidden />مشهد قصصي</span>
      </div>
      {d.scene.map((s, i) => <Line key={i} id={s.who} text={s.text} />)}
      <p className="dec-q" id={`${d.id}-q`}><T s={d.question} /></p>
      <div className="dec-opts" role="radiogroup" aria-labelledby={`${d.id}-q`}>
        {d.options.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={pick === x.id}
            className={`dec-opt${pick === x.id ? ` ${VERDICT[x.verdict].cls}` : ''}`} onClick={() => choose(x.id)}>
            <T s={x.label} />
          </button>
        ))}
      </div>
      {o && (
        <div className={`dec-out ${VERDICT[o.verdict].cls}`} ref={outRef} tabIndex={-1} aria-live="polite">
          <Line id={o.reaction.who} text={o.reaction.text} />
          <p className="dec-verdict">{(() => { const V = VERDICT[o.verdict]; return <><V.Icon {...icon} />{V.label}</>; })()}</p>
          <p><strong>النتيجة:</strong> <T s={o.outcome} /></p>
          <div className="dec-concept">
            <span className="quote-l"><BookOpen {...icon} size={16} /> المفهوم المقرر: <T s={d.concept.title} /></span>
            <blockquote>«<T s={d.concept.quote} />»</blockquote>
            {d.concept.more && <blockquote>«<T s={d.concept.more.quote} />»</blockquote>}
            <p className="dec-links">
              <a href={link(d.concept.section)}>راجع القسم <bdi dir="ltr">{d.concept.section}</bdi><ArrowLeft {...icon} size={16} /></a>
              {d.concept.more && <a href={link(d.concept.more.section)}>والقسم <bdi dir="ltr">{d.concept.more.section}</bdi><ArrowLeft {...icon} size={16} /></a>}
            </p>
          </div>
          <button type="button" className="btn" onClick={() => setPick(null)}><RotateCcw {...icon} />جرّب خيارًا آخر</button>
        </div>
      )}
    </section>
  );
}
