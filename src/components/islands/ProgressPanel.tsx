import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, Award, Backpack, ClipboardCheck, Download, Factory, FileSignature, GitFork, Languages, Layers, Lock, Network, RefreshCcw, RotateCcw, Star,
  ThumbsDown, ThumbsUp, Trophy, TrendingUp, Truck, Upload, type LucideIcon,
} from 'lucide-react';
import { empty, importJson, load, reset, type Progress } from '../../lib/progress';
import { PART_LABEL } from '../../lib/exam-types';
import { splitLtr } from '../../lib/parser/inline';
import { NOUNS, formatCount } from '../../lib/arabic';
import { InlineView } from './InlineView';

export interface ChapterInfo { n: number; title: string; mission: string; badge: { name: string; icon: string }; sections: { num: string; id: string; title: string }[] }
export interface DecisionInfo { id: string; chapter: number; after: string; title: string; options: { id: string; label: string; verdict: 'best' | 'ok' | 'weak' }[] }
interface Props { chapters: ChapterInfo[]; decisions: DecisionInfo[]; cardTotal: number; base: string; labs?: { slug: string; title: string }[] }

const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
const ICONS: Record<string, LucideIcon> = { Network, TrendingUp, RefreshCcw, FileSignature, Layers, Truck };
const VERDICT = {
  best: { label: 'أفضل خيار', Icon: Star },
  ok: { label: 'خيار ممكن بثمن', Icon: ThumbsUp },
  weak: { label: 'خيار ضعيف', Icon: ThumbsDown },
} as const;
const date = (t: number) =>
  new Date(t).toLocaleString('ar-u-ca-gregory-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export default function ProgressPanel({ chapters, decisions, cardTotal, base, labs = [] }: Props) {
  const [p, setP] = useState<Progress>(empty);
  const [msg, setMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const refresh = () => setP(load());
    refresh();
    addEventListener('progress-change', refresh);
    addEventListener('storage', refresh);
    return () => { removeEventListener('progress-change', refresh); removeEventListener('storage', refresh); };
  }, []);

  const chapterStats = chapters.map((c) => {
    const done = c.sections.filter((s) => p.sections[s.num]).length;
    const next = c.sections.find((s) => !p.sections[s.num]);
    return { ...c, done, next, earned: done === c.sections.length };
  });
  const allSections = chapters.reduce((a, c) => a + c.sections.length, 0);
  const doneSections = chapterStats.reduce((a, c) => a + c.done, 0);
  const taken = decisions.filter((d) => p.decisions[d.id]);
  const cards = Object.values(p.cards);
  const known = cards.filter((s) => s === 'known').length;
  const review = cards.filter((s) => s === 'review').length;
  const best = p.exams.reduce((m, e) => Math.max(m, pct(e.score, e.max)), 0);
  const topMistakes = Object.entries(p.mistakes ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const badges: { name: string; Icon: LucideIcon; rule: string; earned: boolean }[] = [
    ...chapterStats.map((c) => ({ name: c.badge.name, Icon: ICONS[c.badge.icon] ?? Award, rule: `أنهِ كل أقسام الفصل ${c.n} (${formatCount(c.sections.length, NOUNS.section)})`, earned: c.earned })),
    { name: 'صاحب القرار', Icon: GitFork, rule: `اتخذ نقاط القرار كلها (${decisions.length})`, earned: taken.length === decisions.length },
    { name: 'ذاكرة المصطلحات', Icon: Languages, rule: `علّم البطاقات كلها «أعرفها» (${cardTotal})`, earned: known >= cardTotal },
    { name: 'جاهز للاختبار', Icon: ClipboardCheck, rule: 'احصل على 80% أو أكثر في محاولة اختبار', earned: best >= 80 },
    { name: 'المرحلة الأولى', Icon: Factory, rule: 'اجمع شارات المهام 1–3', earned: chapterStats.filter((c) => c.n <= 3).every((c) => c.earned) },
    { name: 'المرحلة الثانية: حقائب رِفد', Icon: Backpack, rule: 'اجمع شارات المهام 4–6', earned: chapterStats.filter((c) => c.n >= 4).every((c) => c.earned) },
    { name: 'الرحلة كاملة', Icon: Trophy, rule: `اجمع شارات المهام الست`, earned: chapterStats.every((c) => c.earned) },
  ];

  const exportFile = () => {
    const blob = new Blob([JSON.stringify(load(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `erp-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg('صُدِّر تقدّمك إلى ملف JSON.');
  };
  const importFile = async (f: File | undefined) => {
    if (!f) return;
    const ok = importJson(await f.text());
    setMsg(ok ? 'استُورد التقدّم بنجاح.' : 'تعذّر الاستيراد: الملف ليس ملف تقدّم صالحًا من هذا الموقع.');
    if (fileRef.current) fileRef.current.value = '';
  };
  const doReset = () => { reset(); setConfirmReset(false); setMsg('أُعيد ضبط التقدّم. بدأت الرحلة من جديد.'); };
  const secHref = (c: number, id: string) => `${base}/chapter/${c}/#${id}`;

  return (
    <div className="pg">
      <section className="pg-card pg-overall" aria-labelledby="pg-all">
        <h2 id="pg-all"><Trophy {...icon} size={22} />الإنجاز الكلي</h2>
        <p className="pg-big"><b>{pct(doneSections, allSections)}%</b><span>{doneSections} من {formatCount(allSections, NOUNS.section)}</span></p>
        <span className="meter" aria-hidden="true"><span style={{ inlineSize: `${pct(doneSections, allSections)}%` }} /></span>
        {p.last && <p className="pg-last">آخر موضع: <a href={p.last.href}>{p.last.title}</a></p>}
      </section>

      <section aria-labelledby="pg-ch">
        <h2 id="pg-ch">الفصول</h2>
        <div className="pg-chapters">
          {chapterStats.map((c) => {
            const I = ICONS[c.badge.icon] ?? Award;
            return (
              <div className="pg-card" key={c.n}>
                <p className="pg-kicker"><I {...icon} />{c.mission}</p>
                <h3><InlineView nodes={splitLtr(c.title)} /></h3>
                <span className="meter" role="progressbar" aria-valuenow={pct(c.done, c.sections.length)} aria-valuemin={0} aria-valuemax={100} aria-label={`إنجاز الفصل ${c.n}`}>
                  <span style={{ inlineSize: `${pct(c.done, c.sections.length)}%` }} />
                </span>
                <p className="pg-meta"><b>{pct(c.done, c.sections.length)}%</b> · {c.done} من {formatCount(c.sections.length, NOUNS.section)}</p>
                {c.next
                  ? <a className="btn" href={secHref(c.n, c.next.id)}>{c.done ? 'أكمل من' : 'ابدأ من'} <bdi dir="ltr">{c.next.num}</bdi><ArrowLeft {...icon} /></a>
                  : <p className="pg-ok">أنهيت كل أقسام هذا الفصل.</p>}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="pg-badges">
        <h2 id="pg-badges">الشارات <span className="chip-n">{badges.filter((b) => b.earned).length}/{badges.length}</span></h2>
        <ul className="pg-badges">
          {badges.map((b) => (
            <li key={b.name} className={b.earned ? 'earned' : ''}>
              <span className="pg-badge-icon"><b.Icon size={28} strokeWidth={1.75} aria-hidden /></span>
              <strong>{b.name}</strong>
              <span className="pg-rule">{b.earned ? 'حصلت عليها' : <><Lock size={13} strokeWidth={1.75} aria-hidden /> {b.rule}</>}</span>
            </li>
          ))}
        </ul>
      </section>

      {labs.length > 0 && (
        <section aria-labelledby="pg-labs">
          <h2 id="pg-labs">مختبرات التحدي</h2>
          <ul className="pg-list">
            {labs.map((l) => {
              const r = p.labs?.[l.slug];
              return (
                <li key={l.slug}>
                  <a href={`${base}/labs/${l.slug}/`}><InlineView nodes={splitLtr(l.title)} /></a>
                  <span className="pg-muted">{r ? ` أفضل نتيجة ${r.best} / ${r.max} · المحاولات: ${r.attempts}` : ' لم تبدأه بعد'}</span>
                </li>
              );
            })}
          </ul>
          {topMistakes.length > 0 && (
            <p className="pg-muted">أكثر الأقسام التي ظهرت فيها أخطاؤك في المختبرات: {topMistakes.map(([s, n], i) => (
              <span key={s}>{i > 0 && '، '}<a href={`${base}/chapter/${s.split('.')[0]}/#s-${s.replace('.', '-')}`}><bdi dir="ltr">{s}</bdi></a> ({n})</span>
            ))}</p>
          )}
        </section>
      )}

      <section aria-labelledby="pg-dec">
        <h2 id="pg-dec">نقاط القرار <span className="chip-n">{taken.length}/{decisions.length}</span> <span className="badge">من وحي الحكاية</span></h2>
        <ul className="pg-list">
          {decisions.map((d) => {
            const o = d.options.find((x) => x.id === p.decisions[d.id]);
            const V = o && VERDICT[o.verdict];
            return (
              <li key={d.id}>
                <a href={secHref(d.chapter, `s-${d.after.replace('.', '-')}`)}><InlineView nodes={splitLtr(d.title)} /></a>
                {o && V
                  ? <span className={`pg-verdict is-${o.verdict}`}><V.Icon {...icon} size={15} />{V.label}: <InlineView nodes={splitLtr(o.label)} /></span>
                  : <span className="pg-muted">لم تتخذه بعد · بعد القسم <bdi dir="ltr">{d.after}</bdi></span>}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="pg-grid">
        <section className="pg-card" aria-labelledby="pg-cards">
          <h2 id="pg-cards"><Layers {...icon} size={22} />البطاقات</h2>
          <dl className="pg-stats">
            <div><dt>أعرفها</dt><dd className="ok">{known}</dd></div>
            <div><dt>أراجعها</dt><dd className="bad">{review}</dd></div>
            <div><dt>لم تُقيَّم</dt><dd>{Math.max(0, cardTotal - known - review)}</dd></div>
          </dl>
          <a className="btn" href={`${base}/flashcards/`}>إلى البطاقات<ArrowLeft {...icon} /></a>
        </section>

        <section className="pg-card" aria-labelledby="pg-data">
          <h2 id="pg-data"><Download {...icon} size={22} />بياناتك</h2>
          <p className="pg-muted">يُحفظ التقدّم في هذا المتصفح فقط. صدّره ملفًا لتنقله إلى جهاز آخر.</p>
          <div className="pg-actions">
            <button type="button" className="btn" onClick={exportFile}><Download {...icon} />تصدير تقدّمي</button>
            <button type="button" className="btn" onClick={() => fileRef.current?.click()}><Upload {...icon} />استيراد تقدّمي</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => importFile(e.target.files?.[0])} />
            {!confirmReset
              ? <button type="button" className="btn pg-danger" onClick={() => setConfirmReset(true)}><RotateCcw {...icon} />إعادة ضبط</button>
              : <span className="pg-confirm" role="group" aria-label="تأكيد إعادة الضبط">
                  سيُحذف كل التقدّم في هذا المتصفح.
                  <button type="button" className="btn pg-danger" onClick={doReset} autoFocus>نعم، احذفه</button>
                  <button type="button" className="btn" onClick={() => setConfirmReset(false)}>إلغاء</button>
                </span>}
          </div>
          <p className="pg-msg" role="status">{msg}</p>
        </section>
      </div>

      <section aria-labelledby="pg-exams">
        <h2 id="pg-exams"><ClipboardCheck {...icon} size={22} />محاولات الاختبار</h2>
        {p.exams.length === 0
          ? <p className="pg-muted">لا محاولات بعد. <a href={`${base}/exam/`}>ابدأ الاختبار التدريبي</a>.</p>
          : (
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>التاريخ</th><th>الوضع</th><th>الدرجة</th>{Object.keys(PART_LABEL).map((k) => <th key={k}>{PART_LABEL[k as keyof typeof PART_LABEL]}</th>)}</tr></thead>
                <tbody>
                  {[...p.exams].sort((a, b) => b.at - a.at).map((e) => (
                    <tr key={e.at}>
                      <td>{date(e.at)}</td>
                      <td>{e.mode === 'simulation' ? 'محاكاة' : 'تدريب'}</td>
                      <td className="num"><b>{pct(e.score, e.max)}%</b> ({e.score}/{e.max})</td>
                      {Object.keys(PART_LABEL).map((k) => <td key={k} className="num">{e.byPart[k] ? `${e.byPart[k][0]}/${e.byPart[k][1]}` : '—'}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>
    </div>
  );
}
