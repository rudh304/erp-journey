import { useState } from 'react';
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { GripVertical, X } from 'lucide-react';
import { InlineView } from '../InlineView';
import type { PublicQuestion } from '../../../lib/exam-types';

type MatchQ = Extract<PublicQuestion, { part: 'match' }>;
const icon = { size: 16, strokeWidth: 1.75, 'aria-hidden': true } as const;

interface Props {
  q: MatchQ;
  value: Record<string, string>;            // left n → right letter
  onChange: (v: Record<string, string>) => void;
  locked: boolean;
  /** after grading: correct letter per row */
  correct?: Record<string, string>;
}

function Chip({ letter, text, selected, used, locked, onPick }: { letter: string; text: MatchQ['right'][number]['text']; selected: boolean; used: boolean; locked: boolean; onPick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `r-${letter}`, disabled: locked });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <li ref={setNodeRef} style={style} className={`mq-chip${selected ? ' is-sel' : ''}${used ? ' is-used' : ''}${isDragging ? ' is-drag' : ''}`}>
      <button type="button" className="mq-chip-btn" onClick={onPick} disabled={locked} aria-pressed={selected}
        aria-label={`التعريف ${letter}${used ? ' (مستخدم)' : ''}: اضغط لاختياره ثم اختر المصطلح`}>
        <span className="mq-letter">{letter}</span>
        <span className="mq-text"><InlineView nodes={text} /></span>
      </button>
      {!locked && (
        <span className="mq-grip" {...listeners} {...attributes} aria-label={`اسحب التعريف ${letter}`} role="button" tabIndex={0}>
          <GripVertical {...icon} />
        </span>
      )}
    </li>
  );
}

function Slot({ n, text, assigned, rightText, selectedLetter, locked, verdict, onAssign, onClear }: {
  n: string; text: MatchQ['left'][number]['text']; assigned?: string; rightText?: MatchQ['right'][number]['text'];
  selectedLetter: string | null; locked: boolean; verdict?: 'ok' | 'bad'; onAssign: () => void; onClear: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `l-${n}`, disabled: locked });
  return (
    <li ref={setNodeRef} className={`mq-slot${isOver ? ' is-over' : ''}${verdict ? ` is-${verdict}` : ''}`}>
      <span className="mq-n">{n}</span>
      <span className="mq-term"><InlineView nodes={text} /></span>
      <button type="button" className="mq-target" onClick={onAssign} disabled={locked || (!selectedLetter && !assigned)}
        aria-label={assigned ? `مقترن بالتعريف ${assigned}` : selectedLetter ? `اربط بالتعريف ${selectedLetter}` : 'لم يُربط بعد'}>
        {assigned ? <><span className="mq-letter">{assigned}</span><span className="mq-text"><InlineView nodes={rightText!} /></span></> : <span className="mq-empty">{selectedLetter ? `ضع ${selectedLetter} هنا` : 'أفلت تعريفًا هنا'}</span>}
      </button>
      {assigned && !locked && <button type="button" className="mq-clear" onClick={onClear} aria-label={`إلغاء ربط ${n}`}><X {...icon} /></button>}
    </li>
  );
}

export default function MatchQuestion({ q, value, onChange, locked, correct }: Props) {
  const [sel, setSel] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );
  const assign = (n: string, letter: string) => {
    const next = Object.fromEntries(Object.entries(value).filter(([, l]) => l !== letter)); // a letter is used once
    next[n] = letter;
    onChange(next);
    setSel(null);
  };
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over) return;
    assign(String(e.over.id).slice(2), String(e.active.id).slice(2));
  };
  const used = new Set(Object.values(value));
  const textOf = (letter: string) => q.right.find((r) => r.letter === letter)!.text;

  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd}
      accessibility={{ screenReaderInstructions: { draggable: 'لاختيار التعريف اضغط مسافة، ثم استخدم الأسهم وأفلته بمسافة. أو اضغط على التعريف ثم على المصطلح.' } }}>
      <p className="lab-note">اسحب كل تعريف إلى المصطلح المناسب، أو اضغط على التعريف ثم على خانة المصطلح.</p>
      <div className="mq">
        <div>
          <h4 className="mq-h"><span className="mq-sub"><InlineView nodes={q.headNum} /></span> · <InlineView nodes={q.headLeft} /></h4>
          <ol className="mq-left">
            {q.left.map((l) => (
              <Slot key={l.n} n={l.n} text={l.text} assigned={value[l.n]} rightText={value[l.n] ? textOf(value[l.n]) : undefined}
                selectedLetter={sel} locked={locked}
                verdict={correct ? (value[l.n] === correct[l.n] ? 'ok' : 'bad') : undefined}
                onAssign={() => { if (sel) assign(l.n, sel); }}
                onClear={() => onChange(Object.fromEntries(Object.entries(value).filter(([k]) => k !== l.n)))} />
            ))}
          </ol>
        </div>
        <div>
          <h4 className="mq-h"><span className="mq-sub"><InlineView nodes={q.headLetter} /></span> · <InlineView nodes={q.headRight} /></h4>
          <ul className="mq-right">
            {q.right.map((r) => (
              <Chip key={r.letter} letter={r.letter} text={r.text} selected={sel === r.letter} used={used.has(r.letter)} locked={locked}
                onPick={() => setSel((s) => (s === r.letter ? null : r.letter))} />
            ))}
          </ul>
        </div>
      </div>
    </DndContext>
  );
}
