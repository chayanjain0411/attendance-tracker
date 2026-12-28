import { ATTENDANCE_OPTIONS } from '../constants/attendanceStatus';
import type { AttendanceStatus } from '../types';

interface AttendancePillsProps {
  /** Names the class for screen readers */
  label: string;
  value: AttendanceStatus | undefined;
  /** Called with undefined when the active pill is tapped again */
  onChange: (status: AttendanceStatus | undefined) => void;
}

export function AttendancePills({ label, value, onChange }: AttendancePillsProps) {
  return (
    <div role="group" aria-label={`Attendance for ${label}`} className="flex gap-1">
      {ATTENDANCE_OPTIONS.map(({ status, label: text, colors }) => {
        const isActive = status === value;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(isActive ? undefined : status)}
            className={`min-h-11 min-w-0 flex-auto touch-manipulation rounded-full px-0.5 text-[11px] leading-tight font-medium min-[360px]:px-1 min-[360px]:text-xs ${isActive ? colors : 'bg-zinc-100 text-zinc-700 active:bg-zinc-200'}`}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}
