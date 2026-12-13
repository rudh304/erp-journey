import { describe, expect, it } from 'vitest';
import { parseDoc, storyLine } from '../src/lib/parser/blocks';
import { parseInline, inlineText } from '../src/lib/parser/inline';
import { loadDocs } from '../src/lib/content';

describe('inline', () => {
  it('parses bold containing a term', () => {
    const n = parseInline('**قاعدة بيانات مشتركة** {{Shared Database}}');
    expect(n[0]).toMatchObject({ t: 'bold' });
    expect(n.at(-1)).toEqual({ t: 'term', v: 'Shared Database' });
  });

  it('isolates identifiers and calculations as LTR runs', () => {
    const n = parseInline('رقم الطلب SO-2026-025 والتمويل 4,645 + 810 = 5,455 ريالًا');
    const ltr = n.filter((x) => x.t === 'ltr');
    expect(ltr.map((x) => x.v)).toEqual(['SO-2026-025', '4,645 + 810 = 5,455']);
    expect(ltr[1]).toMatchObject({ calc: true });
  });

  it('keeps section numbers like 2.22 together', () => {
    const n = parseInline('2.22 ERP وسلسلة القيمة');
    expect(n[0]).toEqual({ t: 'ltr', v: '2.22 ERP' });
  });

  it('keeps RTL sequences in reading order and parentheses with the Arabic', () => {
    const ltr = (s: string) => parseInline(s).filter((x) => x.t === 'ltr').map((x) => x.v);
    expect(ltr('المخزون ← MRP ← MRP II')).toEqual(['MRP', 'MRP II']);
    expect(ltr('Stabilization (90 يومًا)')).toEqual(['Stabilization', '90']);
    expect(ltr('شاملة / Vanilla / منتصف الطريق')).toEqual(['Vanilla']);
    expect(ltr('Enterprise Resource Planning (ERP) نظام')).toEqual(['Enterprise Resource Planning (ERP)']);
  });

  it('never loses text', () => {
    const s = 'نص **غامق {{Term}}** ثم PO-RF-101-01 (10 مكاتب).';
    expect(inlineText(parseInline(s))).toBe(s.replace(/\*\*|\{\{|\}\}/g, ''));
  });
});

describe('blocks', () => {
  const src = [
    '# عنوان', '[story: البداية]', 'تقول م. ريم: «مرحبًا».', '[/]',
    '## 1.1 قسم', '- نقطة', '-- فرعية', '1. أول', '|w=1,2|', '|أ|ب|', '|1|2|',
    'IMG: ../diagrams/pyramid.png | 16', '[think]', 'سؤال؟', '**الجواب:** جواب.', '[/]', '---',
  ].join('\n');
  const doc = parseDoc('10_x.md', src);

  it('splits title, lead and sections', () => {
    expect(doc.titleRaw).toBe('عنوان');
    expect(doc.lead).toHaveLength(1);
    expect(doc.sections[0]).toMatchObject({ num: '1.1', id: 's-1-1' });
  });

  it('parses lists, tables, images and think answers', () => {
    const kinds = doc.sections[0].blocks.map((b) => b.k);
    expect(kinds).toEqual(['ul', 'ol', 'table', 'img', 'box']);
    const ul = doc.sections[0].blocks[0] as any;
    expect(ul.items[0].sub).toHaveLength(1);
    const table = doc.sections[0].blocks[2] as any;
    expect(table.weights).toEqual([1, 2]);
    expect(table.rows).toHaveLength(1);
    const think = doc.sections[0].blocks[4] as any;
    expect(think.body).toHaveLength(1);
    expect(think.answer).toHaveLength(1);
  });

  it('attributes story speech only after a colon', () => {
    expect(storyLine('تقول م. ريم: «سؤال».')?.speaker).toBe('م. ريم');
    expect(storyLine('ملف عنوانه «شركة نماء» على المكتب')).toBeUndefined();
    expect(storyLine('تشرح لـ منى: «ERP استثمار»')).toBeUndefined();
  });

  it('recognises the speakers of story lines', () => {
    expect(storyLine('هنا تبتسم منى: «هذا بالضبط».')?.speaker).toBe('منى');
    expect(storyLine('يقول طارق (الإنتاج): «لا يكفيني».')?.speaker).toBe('طارق');
  });

  it('reads question lines that carry their own id, with their options', () => {
    const d = parseDoc('96_x.md', ['## القسم', 'c4-6-mcq-2. سؤال؟', '-- أ) خيار', '-- ب) خيار', '', 'c4-6-tf-1. عبارة.', 'c4-6-tf-2. عبارة أخرى.'].join('\n'));
    const [q, tf] = d.sections[0].blocks as any[];
    expect(q).toMatchObject({ k: 'ol', start: 2, items: [{ id: 'c4-6-mcq-2' }] });
    expect(q.items[0].sub).toHaveLength(2);
    expect(tf.items.map((i: any) => i.id)).toEqual(['c4-6-tf-1', 'c4-6-tf-2']);
  });

  it('parses a table inside a box (the compare table of 5.19)', () => {
    const d = parseDoc('51_x.md', ['## 5.19 قسم', '[compare: جدول]', '|w=1,2|', '|أ|ب|', '|1|2|', '[/]'].join('\n'));
    const box = d.sections[0].blocks[0] as any;
    expect(box.body[0]).toMatchObject({ k: 'table', weights: [1, 2] });
    expect(box.body[0].rows).toHaveLength(1);
  });

  it('rejects unclosed boxes', () => {
    expect(() => parseDoc('x.md', '[exam]\nنص')).toThrow(/not closed/);
  });
});

describe('real content', () => {
  const docs = loadDocs();
  const count = (type: string) => {
    let n = 0;
    const walk = (bs: any[]) => bs.forEach((b) => { if (b.k === 'box') { if (b.type === type) n++; walk(b.body); } });
    docs.forEach((d) => { walk(d.lead); d.sections.forEach((s) => walk(s.blocks)); });
    return n;
  };

  it('parses all 28 files', () => expect(docs).toHaveLength(28));

  it('finds every box', () => {
    expect([count('think'), count('term'), count('exam'), count('story')]).toEqual([54, 44, 31, 19]); // after condensing chapters 1–5
  });

  it('has contiguous section numbers per chapter', () => {
    for (const [ch, last] of [[1, 34], [2, 25], [3, 44], [4, 32], [5, 31], [6, 13]]) {
      const nums = docs.filter((d) => d.file.startsWith(String(ch))).flatMap((d) => d.sections.map((s) => s.num));
      expect(nums).toEqual(Array.from({ length: last }, (_, i) => `${ch}.${i + 1}`));
    }
  });
});
