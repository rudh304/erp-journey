import { useEffect, useState, type ReactNode } from 'react';
import { num } from '../../../lib/format';
import { countForm, type CountForms } from '../../../lib/arabic';

/** Small shared building blocks for the labs. */

/** Accept Western or Arabic-Indic digits and the Arabic decimal separator. */
export function parseNum(s: string): number {
  const western = s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[,٬]/g, '') // thousands separators, as in 4,645
    .replace(/٫/g, '.');
  return Number.parseFloat(western);
}

/**
 * Numeric field. A text input (not type="number"): Chromium renders number inputs with
 * Arabic-Indic digits on an Arabic page, and the course always uses Western digits.
 */
export function NumField({ label, value, onChange, step = 1, min = 0, suffix, id }: {
  label: ReactNode; value: number; onChange: (v: number) => void; step?: number; min?: number; suffix?: string; id: string;
}) {
  const [text, setText] = useState(String(value));
  // follow external resets
  useEffect(() => { if (parseNum(text) !== value) setText(String(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const commit = (v: number) => onChange(Math.max(min, Math.round(v * 100) / 100));
  return (
    <label className="nf" htmlFor={id}>
      <span className="nf-l">{label}</span>
      <span className="nf-box">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          dir="ltr"
          autoComplete="off"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const v = parseNum(e.target.value);
            if (Number.isFinite(v)) commit(v);
          }}
          onBlur={() => setText(String(value))}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              commit(value + (e.key === 'ArrowUp' ? step : -step));
            }
          }}
        />
        {suffix && <span className="nf-s">{suffix}</span>}
      </span>
    </label>
  );
}

export function N({ v, frac = 0 }: { v: number; frac?: number }) {
  return <bdi className="n" dir="ltr">{num(v, frac)}</bdi>;
}

/** A number with its agreeing noun: <Count v={15} f={NOUNS.desk} /> → "15 مكتبًا"; 2 → "مكتبان". */
export function Count({ v, f, frac = 0 }: { v: number; f: CountForms; frac?: number }) {
  const { noun, withNumber } = countForm(v, f);
  return withNumber ? <><N v={v} frac={frac} /> {noun}</> : <>{noun}</>;
}

export function Calc({ children }: { children: ReactNode }) {
  return <bdi className="calc" dir="ltr">{children}</bdi>;
}

export function Table({ head, rows, caption, className }: { head: ReactNode[]; rows: ReactNode[][]; caption?: ReactNode; className?: string }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={typeof caption === 'string' ? caption : 'جدول'}>
      <table className={`data ${className ?? ''}`}>
        {caption && <caption className="lab-caption">{caption}</caption>}
        <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={typeof c === 'number' ? 'num' : undefined}>{typeof c === 'number' ? <N v={c} /> : c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Match({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <p className={`lab-match ${ok ? 'is-ok' : 'is-off'}`} role="status">{children}</p>;
}
