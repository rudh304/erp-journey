import { useState } from 'react';
import { Eye, EyeOff, Shuffle } from 'lucide-react';
import { InlineView } from './InlineView';
import type { Comparison } from '../../lib/glossary';

interface Props { items: Comparison[] }
type Hide = 'none' | 'first' | 'second' | 'random';
const SETS = [{ v: 0, label: 'كل المقارنات' }, { v: 1, label: 'الفصول 1–3' }, { v: 2, label: 'الفصول 4–6' }];
const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;

export default function Comparisons({ items: all }: Props) {
  const [set, setSet] = useState(0);
  const items = set ? all.filter((c) => c.set === set) : all;
  const [hide, setHide] = useState<Hide>('none');
  const [seed, setSeed] = useState(1);
  const [shown, setShown] = useState<Set<string>>(new Set());

  const hiddenSide = (i: number): 0 | 1 | null => {
    if (hide === 'none') return null;
    if (hide === 'first') return 0;
    if (hide === 'second') return 1;
    return ((i * 7 + seed * 13) % 2) as 0 | 1;
  };

  const setMode = (h: Hide) => { setHide(h); setShown(new Set()); if (h === 'random') setSeed((s) => s + 1); };
  const reveal = (id: string) => setShown((s) => new Set(s).add(id));

  return (
    <div className="cmp">
      <div className="chips" role="group" aria-label="الفصول">
        {SETS.map((x) => (
          <button key={x.v} type="button" className="chip" aria-pressed={set === x.v} onClick={() => { setSet(x.v); setShown(new Set()); }}>
            {x.label} <span className="chip-n">{x.v ? all.filter((c) => c.set === x.v).length : all.length}</span>
          </button>
        ))}
      </div>
      <div className="chips" role="group" aria-label="وضع اختبر نفسك">
        <button type="button" className="chip" aria-pressed={hide === 'none'} onClick={() => setMode('none')}><Eye {...icon} size={16} />عرض كامل</button>
        <button type="button" className="chip" aria-pressed={hide === 'first'} onClick={() => setMode('first')}><EyeOff {...icon} size={16} />أخفِ العمود الأول</button>
        <button type="button" className="chip" aria-pressed={hide === 'second'} onClick={() => setMode('second')}><EyeOff {...icon} size={16} />أخفِ العمود الثاني</button>
        <button type="button" className="chip" aria-pressed={hide === 'random'} onClick={() => setMode('random')}><Shuffle {...icon} size={16} />إخفاء عشوائي</button>
      </div>
      {hide !== 'none' && <p className="cmp-hint">اختبر نفسك: تذكّر الجانب المخفي ثم اكشفه.</p>}
      <ol className="cmp-list">
        {items.map((c, i) => {
          const h = shown.has(c.id) ? null : hiddenSide(i);
          const side = (k: 0 | 1) => (
            <div className={`cmp-side cmp-${k ? 'b' : 'a'}`}>
              <span className="cmp-label"><InlineView nodes={c.labels[k]} /></span>
              {h === k ? (
                <button type="button" className="cmp-reveal" onClick={() => reveal(c.id)}>
                  <Eye {...icon} size={16} />اكشف
                </button>
              ) : (
                <p><InlineView nodes={k ? c.second : c.first} /></p>
              )}
            </div>
          );
          return (
            <li key={c.id} className="cmp-item">
              <h3 className="cmp-pair"><span className="cmp-n">{i + 1}</span><span><InlineView nodes={c.pair} /></span></h3>
              <div className="cmp-sides">{side(0)}{side(1)}</div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
