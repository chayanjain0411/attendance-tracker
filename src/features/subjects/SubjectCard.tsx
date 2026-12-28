import { HealthBadge } from '../../components/HealthBadge';
import { SubjectDot } from '../../components/ui/SubjectDot';
import {
  formatPercentage,
  type AttendanceHealth,
  type AttendanceStats,
} from '../../lib/attendanceMath';
import { getProfNames } from '../../lib/subjects';
import type { AttendanceLog, ClassSlot, Subject } from '../../types';
import { SubjectHistory } from './SubjectHistory';
import { getVerdict } from './verdict';

const COLORS: Record<AttendanceHealth, { text: string; bar: string }> = {
  safe: { text: 'text-emerald-700', bar: 'bg-emerald-600' },
  warning: { text: 'text-amber-700', bar: 'bg-amber-500' },
  danger: { text: 'text-rose-700', bar: 'bg-rose-600' },
};

interface SubjectCardProps {
  subject: Subject;
  slots: ClassSlot[];
  /** Only this subject's logs */
  logs: AttendanceLog[];
  stats: AttendanceStats;
}

export function SubjectCard({ subject, slots, logs, stats }: SubjectCardProps) {
  const { currentPercentage, status, presentCount, classesHappened, effectiveTotal } = stats;
  const target = subject.targetPercentage;
  const hasStarted = currentPercentage !== null;
  const colors = COLORS[status];
  const profNames = getProfNames(slots, subject.id).join(', ');

  return (
    <li className="min-w-0 rounded-2xl bg-white p-4 ring-1 ring-zinc-200">
      <div className="flex items-start gap-2">
        <span className="pt-1.5">
          <SubjectDot color={subject.color} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold break-words">{subject.name}</h2>
          {profNames && <p className="text-sm break-words text-zinc-500">{profNames}</p>}
        </div>
        {hasStarted && <HealthBadge status={status} />}
      </div>

      <p
        className={`mt-3 text-4xl font-bold tracking-tight tabular-nums ${hasStarted ? colors.text : 'text-zinc-400'}`}
      >
        {formatPercentage(currentPercentage)}
      </p>

      <div className="relative mt-2 pb-5">
        <div className="h-2.5 overflow-hidden rounded-full bg-zinc-200">
          <div
            className={`h-full rounded-full ${colors.bar}`}
            style={{ width: `${currentPercentage ?? 0}%` }}
          />
        </div>
        <div
          className="absolute -top-1 flex -translate-x-1/2 flex-col items-center"
          style={{ left: `${target}%` }}
          aria-hidden
        >
          <span className="h-4.5 w-0.5 bg-zinc-900 ring-1 ring-white" />
          <span className="text-xs text-zinc-600">{target}%</span>
        </div>
      </div>

      <p className="mt-1 text-sm font-medium">{getVerdict(stats, target)}</p>

      <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-zinc-100 pt-3 text-sm">
        <div>
          <dt className="text-zinc-500">Present / Happened</dt>
          <dd className="font-medium tabular-nums">
            {presentCount} / {classesHappened}
          </dd>
        </div>
        <div>
          <dt className="text-zinc-500">Effective total</dt>
          <dd className="font-medium tabular-nums">
            {effectiveTotal}
            {effectiveTotal !== subject.totalExpectedClasses && (
              <span className="font-normal text-zinc-500">
                {' '}
                of {subject.totalExpectedClasses}
              </span>
            )}
          </dd>
        </div>
      </dl>

      {logs.length > 0 && <SubjectHistory logs={logs} />}
    </li>
  );
}
