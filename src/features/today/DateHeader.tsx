import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, DAY_NAMES, formatDate, fromISODate } from '../../lib/dates';
import type { ISODate } from '../../types';

interface DateHeaderProps {
  date: ISODate;
  today: ISODate;
  onChange: (date: ISODate) => void;
  markedCount: number;
  classCount: number;
}

export function DateHeader({ date, today, onChange, markedCount, classCount }: DateHeaderProps) {
  const allMarked = markedCount === classCount;
  const arrowClass =
    'grid size-11 shrink-0 touch-manipulation place-items-center rounded-full bg-white text-zinc-700 ring-1 ring-zinc-200 ring-inset active:bg-zinc-100';

  return (
    <header className="mb-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label="Previous day"
          className={arrowClass}
          onClick={() => onChange(addDays(date, -1))}
        >
          <ChevronLeft size={20} />
        </button>
        <div className="min-w-0 text-center" aria-live="polite">
          <h1 className="text-xl font-semibold tracking-tight">{dayTitle(date, today)}</h1>
          <p className="text-sm text-zinc-600">{formatDate(date)}</p>
        </div>
        <button
          type="button"
          aria-label="Next day"
          className={arrowClass}
          onClick={() => onChange(addDays(date, 1))}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Fixed height, so the cards don't jump when the badge or button appears. */}
      <div className="mt-2 flex h-11 items-center justify-center gap-2">
        {classCount > 0 && (
          <span
            role="status"
            className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${allMarked ? 'bg-emerald-50 text-emerald-800' : 'bg-zinc-200/70 text-zinc-700'}`}
          >
            {allMarked && <Check size={13} aria-hidden />}
            {markedCount} of {classCount} {classCount === 1 ? 'class' : 'classes'} marked
          </span>
        )}
        {date !== today && (
          <button
            type="button"
            onClick={() => onChange(today)}
            className="flex h-11 touch-manipulation items-center"
          >
            <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-medium text-white">
              Today
            </span>
          </button>
        )}
      </div>
    </header>
  );
}

function dayTitle(date: ISODate, today: ISODate): string {
  if (date === today) return 'Today';
  if (date === addDays(today, -1)) return 'Yesterday';
  if (date === addDays(today, 1)) return 'Tomorrow';
  return DAY_NAMES[fromISODate(date).getDay()];
}
