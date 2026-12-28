import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { AttendancePills } from '../../components/AttendancePills';
import { DeleteButton } from '../../components/ui/DeleteButton';
import { ATTENDANCE_OPTIONS } from '../../constants/attendanceStatus';
import { useAppData } from '../../hooks/useAppData';
import { formatDate, formatTime } from '../../lib/dates';
import { deleteLog, saveLog } from '../../lib/storage';
import type { AttendanceLog, ID } from '../../types';

const PAGE_SIZE = 10;

export function SubjectHistory({ logs }: { logs: AttendanceLog[] }) {
  const { update } = useAppData();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [editingId, setEditingId] = useState<ID | null>(null);

  const newestFirst = logs.toSorted(
    (a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime),
  );

  return (
    <details className="group mt-2">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium text-zinc-700 [&::-webkit-details-marker]:hidden">
        Recent history ({logs.length})
        <ChevronDown
          size={18}
          className="text-zinc-400 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <ul className="divide-y divide-zinc-100">
        {newestFirst.slice(0, visibleCount).map((log) => {
          const isEditing = log.id === editingId;
          const option = ATTENDANCE_OPTIONS.find((o) => o.status === log.status)!;
          const when = `${formatDate(log.date)}, ${formatTime(log.startTime)}`;
          return (
            <li key={log.id}>
              <button
                type="button"
                aria-expanded={isEditing}
                aria-label={`${when}: ${option.label}. Edit`}
                onClick={() => setEditingId(isEditing ? null : log.id)}
                className="flex min-h-11 w-full items-center justify-between gap-3 py-1 text-left text-sm"
              >
                <span className="min-w-0 text-zinc-700 tabular-nums">{when}</span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${option.colors}`}
                >
                  {option.label}
                </span>
              </button>
              {isEditing && (
                <div className="space-y-1 pb-2">
                  <AttendancePills
                    label={when}
                    value={log.status}
                    onChange={(status) => {
                      // Tapping the current status just closes the editor.
                      if (!status) setEditingId(null);
                      else
                        update(() =>
                          saveLog({ ...log, status, updatedAt: new Date().toISOString() }),
                        );
                    }}
                  />
                  <DeleteButton
                    label="Remove this entry"
                    warning="This class will go back to unmarked."
                    onDelete={() => update(() => deleteLog(log.id))}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {logs.length > visibleCount && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          className="min-h-11 w-full text-sm font-medium text-zinc-600"
        >
          Show older
        </button>
      )}
    </details>
  );
}
