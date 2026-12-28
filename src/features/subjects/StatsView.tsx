import { useAppData } from '../../hooks/useAppData';
import { calculateAttendance, formatPercentage } from '../../lib/attendanceMath';
import { SubjectCard } from './SubjectCard';

export function StatsView() {
  const { data } = useAppData();
  const { subjects, slots, logs } = data;

  const overall = calculateAttendance(logs);
  const items = subjects.map((subject) => {
    const subjectLogs = logs.filter((l) => l.subjectId === subject.id);
    return {
      subject,
      logs: subjectLogs,
      stats: calculateAttendance(
        subjectLogs,
        subject.totalExpectedClasses,
        subject.targetPercentage,
      ),
    };
  });
  const countStatus = (status: string) => items.filter((i) => i.stats.status === status).length;

  return (
    <div className="mx-auto max-w-lg lg:max-w-4xl">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Stats</h1>

      {subjects.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-12 text-center ring-1 ring-zinc-200">
          <p className="font-medium">No subjects yet</p>
          <a
            href="#timetable"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white"
          >
            Set up timetable
          </a>
        </div>
      ) : (
        <>
          <section
            aria-label="All subjects"
            className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 rounded-2xl bg-zinc-900 p-5 text-white"
          >
            <div>
              <p className="text-sm text-zinc-300">Overall</p>
              <p className="text-3xl font-semibold tracking-tight tabular-nums">
                {formatPercentage(overall.currentPercentage)}
              </p>
              <p className="text-sm text-zinc-300 tabular-nums">
                {overall.presentCount} present of {overall.classesHappened} happened
              </p>
            </div>
            <dl className="flex gap-6 text-sm tabular-nums">
              <div>
                <dt className="text-zinc-300">Warning</dt>
                <dd className="text-xl font-semibold text-amber-300">{countStatus('warning')}</dd>
              </div>
              <div>
                <dt className="text-zinc-300">Danger</dt>
                <dd className="text-xl font-semibold text-rose-300">{countStatus('danger')}</dd>
              </div>
            </dl>
          </section>

          <ul className="grid items-start gap-3 lg:grid-cols-2">
            {items.map(({ subject, logs: subjectLogs, stats }) => (
              <SubjectCard
                key={subject.id}
                subject={subject}
                slots={slots}
                logs={subjectLogs}
                stats={stats}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
