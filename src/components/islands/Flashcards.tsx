import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, RefreshCcw, RotateCw, Shuffle } from 'lucide-react';
import { load, update } from '../../lib/progress';
import type { GlossaryEntry } from '../../lib/glossary';

interface Props { entries: GlossaryEntry[] }
type Mode = 'all' | 'review' | 'new';
const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;

const MODES: { v: Mode; label: string }[] = [
  { v: 'all', label: 'كل البطاقات' },
  { v: 'new', label: 'لم أقيّمها بعد' },
  { v: 'review', label: 'التي أراجعها فقط' },
];

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export default function Flashcards({ entries }: Props) {
  const [status, setStatus] = useState<Record<string, 'known' | 'review'>>({});
  const [mode, setMode] = useState<Mode>('all');
  const [chapter, setChapter] = useState(0);
  const [order, setOrder] = useState<string[]>(() => entries.map((e) => e.id));
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => setStatus(load().cards), []);

  const deck = useMemo(() => {
    const byId = new Map(entries.map((e) => [e.id, e]));
    return order
      .map((id) => byId.get(id)!)
      .filter((e) => (chapter ? e.chapters.includes(chapter) : true))
      .filter((e) => (mode === 'all' ? true : mode === 'review' ? status[e.en] === 'review' : !status[e.en]));
    // the deck is fixed while answering; re-filter only when the filters change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, mode, chapter, entries]);

  const card = deck[Math.min(pos, deck.length - 1)];
  const known = entries.filter((e) => status[e.en] === 'known').length;
  const review = entries.filter((e) => status[e.en] === 'review').length;

  const go = useCallback((d: number) => {
    setFlipped(false);
    setPos((p) => Math.max(0, Math.min(deck.length - 1, p + d)));
  }, [deck.length]);

  const mark = useCallback((s: 'known' | 'review') => {
    if (!card) return;
    update((p) => { p.cards[card.en] = s; });
    setStatus((st) => ({ ...st, [card.en]: s }));
    if (pos < deck.length - 1) go(1);
    else setFlipped(false);
  }, [card, pos, deck.length, go]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(1); }   // RTL: left = next
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(-1); }
    else if (e.key === '1') mark('known');
    else if (e.key === '2') mark('review');
  };

  const setFilter = (fn: () => void) => { fn(); setPos(0); setFlipped(false); };

  return (
    <div className="fc" onKeyDown={onKey}>
      <div className="fc-controls">
        <div className="chips" role="group" aria-label="وضع المراجعة">
          {MODES.map((m) => (
            <button key={m.v} type="button" className="chip" aria-pressed={mode === m.v} onClick={() => setFilter(() => setMode(m.v))}>
              {m.label}
              {m.v === 'review' && <span className="chip-n">{review}</span>}
            </button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="الفصل">
          {[0, 1, 2, 3, 4, 5, 6].map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={chapter === c} onClick={() => setFilter(() => setChapter(c))}>
              {c ? `الفصل ${c}` : 'كل الفصول'}
            </button>
          ))}
          <button type="button" className="chip" onClick={() => setFilter(() => setOrder(shuffle(entries.map((e) => e.id))))}>
            <Shuffle {...icon} size={16} />خلط
          </button>
        </div>
      </div>

      <div className="fc-stats" role="status" aria-live="polite">
        <span><Check {...icon} size={16} /> أعرفها: <b>{known}</b></span>
        <span><RefreshCcw {...icon} size={16} /> أراجعها: <b>{review}</b></span>
        <span>من {entries.length}</span>
      </div>

      {!card ? (
        <div className="fc-empty">
          {mode === 'review' ? 'لا توجد بطاقات للمراجعة. أحسنت!' : 'لا توجد بطاقات في هذا الاختيار.'}
        </div>
      ) : (
        <>
          <p className="fc-pos">البطاقة {Math.min(pos, deck.length - 1) + 1} من {deck.length}</p>
          <button
            type="button"
            className={`fc-card${flipped ? ' is-flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            aria-label={flipped ? `الوجه الخلفي: ${card.ar}. ${card.def}. اضغط للقلب` : `المصطلح: ${card.en}. اضغط لإظهار التعريف`}
          >
            <span className="fc-inner">
              <span className="fc-face fc-front" aria-hidden={flipped}>
                <span className="fc-label">المصطلح</span>
                <span className="fc-en" dir="ltr" lang="en">{card.en}</span>
                <span className="fc-hint"><RotateCw {...icon} size={16} />اضغط أو مسافة للقلب</span>
              </span>
              <span className="fc-face fc-back" aria-hidden={!flipped}>
                <span className="fc-ar">{card.ar}</span>
                <span className="fc-def">{card.def}</span>
                {card.section && <span className="fc-ref">القسم <bdi dir="ltr">{card.section}</bdi></span>}
              </span>
            </span>
          </button>
          <div className="fc-actions">
            <button type="button" className="btn fc-known" onClick={() => mark('known')} aria-pressed={status[card.en] === 'known'}>
              <Check {...icon} />أعرفها <kbd>1</kbd>
            </button>
            <button type="button" className="btn fc-review" onClick={() => mark('review')} aria-pressed={status[card.en] === 'review'}>
              <RefreshCcw {...icon} />أراجعها <kbd>2</kbd>
            </button>
          </div>
          <div className="fc-actions">
            <button type="button" className="btn" onClick={() => go(-1)} disabled={pos === 0}><ArrowRight {...icon} />السابقة</button>
            <button type="button" className="btn" onClick={() => go(1)} disabled={pos >= deck.length - 1}>التالية<ArrowLeft {...icon} /></button>
          </div>
          <p className="fc-keys">لوحة المفاتيح: مسافة للقلب · السهمان للتنقل · <kbd>1</kbd> أعرفها · <kbd>2</kbd> أراجعها</p>
        </>
      )}
    </div>
  );
}
