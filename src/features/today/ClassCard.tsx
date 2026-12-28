import { Bell, BellOff } from 'lucide-react';
import { AttendancePills } from '../../components/AttendancePills';
import { HealthBadge } from '../../components/HealthBadge';
import { SubjectDot } from '../../components/ui/SubjectDot';
import { calculateAttendance, formatPercentage } from '../../lib/attendanceMath';
import { formatTime } from '../../lib/dates';
import type { AttendanceLog, AttendanceStatus } from '../../types';
import type { DayClass } from './dayClasses';

interface ClassCardProps {
  item: DayClass;
  /** All logs of this subject */
  subjectLogs: AttendanceLog[];
  onMark: (status: AttendanceStatus | undefined) => void;
  onToggleAlarm: () => void;
}

export function ClassCard({ item, subjectLogs, onMark, onToggleAlarm }: ClassCardProps) {
  const { subject, slot, log, startTime, endTime, profName } = item;
  const { currentPercentage, status } = calculateAttendance(
    subjectLogs,
    subject.totalExpectedClasses,
    subject.targetPercentage,
  );
  const label = `${subject.name}, ${formatTime(startTime)}`;

  return (
    <li className="rounded-2xl bg-white p-3 ring-1 ring-zinc-200">
      <div className="flex min-h-11 items-center justify-between gap-2 pl-1">
        <p className="min-w-0 text-sm break-words text-zinc-600 tabular-nums">
          {formatTime(startTime)} to {formatTime(endTime)}
          {slot?.room && ` · ${slot.room}`}
        </p>
        {slot && (
          <AlarmPill label={label} enabled={slot.alarm.enabled} onToggle={onToggleAlarm} />
        )}
      </div>

      <div className="mb-3 px-1">
        <h2 className="flex items-start gap-2 font-semibold">
          <span className="pt-1.5">
            <SubjectDot color={subject.color} />
          </span>
          <span className="min-w-0 break-words">{subject.name}</span>
        </h2>
        {/* Fixed height, so the pills don't move when the badge appears after a tap. */}
        <div className="flex min-h-6 items-center justify-between gap-3 pl-5">
          <p className="min-w-0 text-sm break-words text-zinc-500">{profName}</p>
          {currentPercentage !== null && (
            <HealthBadge status={status}>{formatPercentage(currentPercentage)}</HealthBadge>
          )}
        </div>
      </div>

      <AttendancePills label={label} value={log?.status} onChange={onMark} />
    </li>
  );
}

interface AlarmPillProps {
  label: string;
  enabled: boolean;
  onToggle: () => void;
}

function AlarmPill({ label, enabled, onToggle }: AlarmPillProps) {
  const Icon = enabled ? Bell : BellOff;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={`Weekly alarm for ${label}`}
      onClick={onToggle}
      className="flex min-h-11 shrink-0 touch-manipulation items-center"
    >
      <span
        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${enabled ? 'bg-zinc-900 text-white' : 'text-zinc-600 ring-1 ring-zinc-300 ring-inset'}`}
      >
        <Icon size={13} aria-hidden />
        {enabled ? 'On' : 'Off'}
      </span>
    </button>
  );
}
