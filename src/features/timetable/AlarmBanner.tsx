import { BellRing } from 'lucide-react';
import { useEffect, useState } from 'react';
import { startAlarmManager, type ActiveAlarm } from '../../lib/alarmManager';
import { formatTime } from '../../lib/dates';

/** Runs the alarms, and shows the ones that ring. Render it once, for the whole app. */
export function AlarmBanner() {
  const [alarms, setAlarms] = useState<ActiveAlarm[]>([]);

  useEffect(() => startAlarmManager((alarm) => setAlarms((current) => [...current, alarm])), []);

  if (alarms.length === 0) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-0 z-20 mx-auto max-w-lg p-3 pt-[max(0.75rem,env(safe-area-inset-top))]"
    >
      <div className="flex items-center gap-3 rounded-2xl bg-zinc-900 p-4 text-white shadow-lg">
        <BellRing size={20} className="shrink-0" aria-hidden />
        <ul className="min-w-0 flex-1 space-y-1">
          {alarms.map(({ slot, subject }, index) => (
            <li key={index} className="break-words">
              <span className="font-medium">{subject.name}</span> at {formatTime(slot.startTime)}
              {slot.room && `, ${slot.room}`}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setAlarms([])}
          className="min-h-11 shrink-0 rounded-xl bg-white/15 px-4 text-sm font-medium active:bg-white/25"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
