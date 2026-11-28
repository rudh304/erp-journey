import { useState } from 'react';
import { RotateCcw, Scale } from 'lucide-react';

/**
 * Project-management triangle (3.32). The three rules quoted come from the content; the
 * project manager's messages are a story scene (badge «من وحي الحكاية»).
 */
type Key = 'scope' | 'time' | 'res';
const LABEL: Record<Key, string> = { scope: 'النطاق', time: 'الوقت', res: 'الموارد' };
const BASE = { scope: 3, time: 3, res: 3 };
const LEVELS = ['ضيّق جدًا', 'ضيّق', 'كما في الخطة', 'أوسع', 'أوسع بكثير'];
const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;

const RULES = {
  scopeUp: 'زيادة النطاق: إذا أضفنا وظائف جديدة، فقد نحتاج وقتًا وموارد إضافية.',
  timeDown: 'تقليل الوقت: إذا أردنا الإنجاز أسرع، فقد نحتاج موارد إضافية أو تقليل النطاق، بحسب طبيعة المهام. وزيادة الموظفين لا تختصر كل الأعمال تلقائيًا.',
  resDown: 'تقليل الموارد: قد نحتاج إعادة جدولة العمل أو تأجيل جزء من النطاق.',
};

export default function PmTriangle() {
  const [v, setV] = useState(BASE);
  const [last, setLast] = useState<Key | null>(null);
  // capacity the project has (time + resources) against what the scope demands
  const gap = v.time + v.res - BASE.time - BASE.res - (v.scope - BASE.scope);
  const balanced = gap >= 0;

  const change = (k: Key, n: number) => { setV((x) => ({ ...x, [k]: n })); setLast(k); };
  const fix = (k: Key) => {
    setV((x) => {
      const need = -(x.time + x.res - BASE.time - BASE.res - (x.scope - BASE.scope));
      if (need <= 0) return x;
      if (k === 'scope') return { ...x, scope: Math.max(1, x.scope - need) };
      return { ...x, [k]: Math.min(5, x[k] + need) };
    });
  };

  const rule =
    v.scope > BASE.scope ? RULES.scopeUp
    : v.time < BASE.time ? RULES.timeDown
    : v.res < BASE.res ? RULES.resDown
    : null;

  const pm = !last ? 'غيّر أحد الأضلاع وسأخبرك بأثره على الآخرين.'
    : balanced ? (gap > 0 ? 'الخطة متوازنة ولدينا هامش. لا تنسَ: كل قرار هنا تمتد آثاره إلى مرحلة إدارة التطبيقات بعد التشغيل.' : 'الخطة متوازنة: ما طلبناه من نطاق يقابله وقت وموارد كافية.')
    : last === 'scope' ? 'أضفتم وظائف جديدة. لن أعد بالموعد نفسه دون وقت أو موارد إضافية، أو توزيع النطاق على مراحل.'
    : last === 'time' ? 'تريدون الإنجاز أسرع؟ نحتاج موارد إضافية أو نقلّص النطاق. وإضافة موظفين لن تختصر كل المهام.'
    : 'خُفّضت الموارد. علينا إعادة جدولة العمل أو تأجيل جزء من النطاق.';

  // triangle: each side's length grows with its value
  const s = (n: number) => 70 + n * 22;
  const A = { x: 200, y: 30 };
  const bx = s(v.time);
  const cx = s(v.res);
  const B = { x: 200 + bx * 0.8, y: 30 + s(v.scope) };
  const C = { x: 200 - cx * 0.8, y: 30 + s(v.scope) };

  return (
    <div className="lab pm">
      <section className="lab-panel pm-grid">
        <div>
          {(Object.keys(LABEL) as Key[]).map((k) => (
            <div key={k} className="slider">
              <label htmlFor={`pm-${k}`}><strong>{LABEL[k]}</strong> <span className="lab-note">{k === 'res' ? '(الأشخاص والميزانية والتجهيزات)' : ''}</span></label>
              <input id={`pm-${k}`} type="range" min={1} max={5} step={1} value={v[k]} onChange={(e) => change(k, Number(e.target.value))}
                aria-valuetext={LEVELS[v[k] - 1]} />
              <span className="slider-v">{LEVELS[v[k] - 1]}</span>
            </div>
          ))}
          <div className="lab-btns">
            <button type="button" className="btn" onClick={() => { setV(BASE); setLast(null); }}><RotateCcw {...icon} />الخطة الأصلية</button>
          </div>
        </div>
        <svg viewBox="0 0 400 300" className={`pm-svg ${balanced ? 'is-ok' : 'is-bad'}`} role="img"
          aria-label={`مثلث المشروع: النطاق ${LEVELS[v.scope - 1]}، الوقت ${LEVELS[v.time - 1]}، الموارد ${LEVELS[v.res - 1]} — ${balanced ? 'متوازن' : 'غير متوازن'}`}>
          <polygon points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`} />
          <text x={(A.x + B.x) / 2 + 14} y={(A.y + B.y) / 2} textAnchor="start">الوقت</text>
          <text x={(A.x + C.x) / 2 - 14} y={(A.y + C.y) / 2} textAnchor="end">الموارد</text>
          <text x={200} y={B.y + 24} textAnchor="middle">النطاق</text>
          <text x={200} y={(A.y + B.y * 2) / 3 + 6} textAnchor="middle" className="pm-state">{balanced ? 'متوازن' : 'غير متوازن'}</text>
        </svg>
      </section>

      <section className="lab-panel" aria-live="polite">
        <div className="chat" style={{ ['--who' as string]: 'var(--navy)' }}>
          <span className="chat-avatar pm-av"><Scale size={22} strokeWidth={1.75} aria-hidden /></span>
          <div className="chat-main">
            <p className="chat-name"><b>مدير المشروع</b> · <span className="badge">من وحي الحكاية</span></p>
            <div className="chat-bubble">{pm}</div>
          </div>
        </div>
        {!balanced && (
          <div className="lab-btns">
            <span className="lab-note">عوّض الفرق:</span>
            <button type="button" className="btn" onClick={() => fix('time')}>بزيادة الوقت</button>
            <button type="button" className="btn" onClick={() => fix('res')}>بزيادة الموارد</button>
            <button type="button" className="btn" onClick={() => fix('scope')}>بتقليل النطاق</button>
          </div>
        )}
        {rule && <blockquote className="quote"><span className="quote-l">من القسم 3.32</span>{rule}</blockquote>}
        <p className="lab-note">القاعدة: <strong>أي تغيير في أحد جوانب المثلث يتطلب تغييرًا في جانب واحد أو أكثر.</strong> وعدم التوازن يقود إلى المخاطر الرئيسية الثلاث (3.4): مخاطر <strong>الجدول</strong> و<strong>الميزانية</strong> و<strong>النطاق</strong>.</p>
      </section>
    </div>
  );
}
