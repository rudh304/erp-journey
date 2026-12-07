import { useMemo, useState } from 'react';
import Fuse from 'fuse.js';
import { Check, Copy, Search, X, ArrowLeft } from 'lucide-react';
import { CHAPTER_NAME, NOUNS, formatCount, normalize } from '../../lib/arabic';
import type { GlossaryEntry } from '../../lib/glossary';

interface Props { entries: GlossaryEntry[]; base: string }

const CHAPTERS = [{ v: 0, label: 'كل الفصول' }, ...[1, 2, 3, 4, 5, 6].map((v) => ({ v, label: CHAPTER_NAME[v] }))];
/** «يرد في الفصول 3 و4» / «يرد في الفصل 5» */
const inChapters = (cs: number[]) => (cs.length === 1 ? `يرد في الفصل ${cs[0]}` : `يرد في الفصول ${cs.slice(0, -1).join('، ')} و${cs[cs.length - 1]}`);
const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // fallback for insecure contexts (file://, old browsers)
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export default function Glossary({ entries, base }: Props) {
  const [q, setQ] = useState('');
  const [ch, setCh] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);

  const fuse = useMemo(() => {
    const docs = entries.map((e) => ({ id: e.id, en: normalize(e.en), ar: normalize(e.ar), def: normalize(e.def) }));
    return new Fuse(docs, {
      keys: [{ name: 'en', weight: 2 }, { name: 'ar', weight: 2 }, { name: 'def', weight: 1 }],
      threshold: 0.34,
      ignoreLocation: true,
      minMatchCharLength: 2,
    });
  }, [entries]);

  const results = useMemo(() => {
    const pool = q.trim() ? fuse.search(normalize(q)).map((r) => entries.find((e) => e.id === r.item.id)!) : entries;
    return ch ? pool.filter((e) => e.chapters.includes(ch)) : pool;
  }, [q, ch, fuse, entries]);

  const onCopy = async (e: GlossaryEntry) => {
    if (await copyText(`${e.en} — ${e.ar}: ${e.def}`)) {
      setCopied(e.id);
      setTimeout(() => setCopied((c) => (c === e.id ? null : c)), 1600);
    }
  };

  return (
    <div className="glossary">
      <div className="g-controls">
        <label className="g-search">
          <Search {...icon} />
          <span className="visually-hidden">ابحث في المصطلحات</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث: مصدر واحد، SSOT…"
            dir="auto"
          />
          {q && (
            <button type="button" className="g-clear" onClick={() => setQ('')} aria-label="مسح البحث"><X {...icon} /></button>
          )}
        </label>
        <div className="chips" role="group" aria-label="تصفية حسب الفصل">
          {CHAPTERS.map((c) => (
            <button key={c.v} type="button" className="chip" aria-pressed={ch === c.v} onClick={() => setCh(c.v)}>
              {c.label}
              <span className="chip-n">{c.v ? entries.filter((e) => e.chapters.includes(c.v)).length : entries.length}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="g-count" role="status" aria-live="polite">{formatCount(results.length, NOUNS.term)}</p>
      <ul className="g-list">
        {results.map((e) => (
          <li key={e.id} className="g-item">
            <div className="g-head">
              <span className="term g-en" dir="ltr" lang="en">{e.en}</span>
              {e.illustrative && <span className="badge g-extra">(مصطلح إضافي للتوضيح)</span>}
              <span className="g-ar">{e.ar}</span>
              {e.arAlso && <span className="g-ar-also">ويُسمّى أيضًا: {e.arAlso}</span>}
            </div>
            <p className="g-def">{e.def}</p>
            <p className="g-meta">
              <span className="g-chs">{inChapters(e.chapters)}</span>
                {e.group && <span>جزء من <span className="term" dir="ltr" lang="en">{e.group}</span></span>}
                {e.note === 'example' && <span>مثال من المحتوى، لا تعريف</span>}
                {e.note === 'nearest' && <span>لا تعريف صريح في المحتوى؛ هذا أقرب وصف ورد في القسم</span>}
            </p>
            <div className="g-actions">
              {e.section && (
                <a href={`${base}/chapter/${e.chapter}/#s-${e.section.replace('.', '-')}`} className="g-link">
                  <span>القسم <bdi dir="ltr">{e.section}</bdi>: {e.sectionTitle}</span>
                  <ArrowLeft {...icon} size={16} />
                </a>
              )}
              <button type="button" className="btn icon-btn g-copy" onClick={() => onCopy(e)} aria-label={`نسخ ${e.en}`}>
                {copied === e.id ? <Check {...icon} /> : <Copy {...icon} />}
                <span className="g-copy-l">{copied === e.id ? 'نُسخ' : 'نسخ'}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      {results.length === 0 && <p className="g-empty">لا توجد نتائج. جرّب كلمة أقصر أو غيّر الفصل.</p>}
    </div>
  );
}
