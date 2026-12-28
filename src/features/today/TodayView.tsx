import { CalendarOff } from 'lucide-react';
import { useState } from 'react';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { toggleAlarm } from '../../lib/alarmManager';
import { DAY_NAMES, fromISODate } from '../../lib/dates';
import { deleteLog, saveAlarm, saveLog } from '../../lib/storage';
import type { AttendanceStatus, ISODate } from '../../types';
import { ClassCard } from './ClassCard';
import { DateHeader } from './DateHeader';
import { createLog, getDayClasses, type DayClass } from './dayClasses';

export function TodayView() {
  const { data, update } = useAppData();
  const today = useToday();
  // null follows today, so an app left open overnight moves on to the new day.
  const [pickedDate, setPickedDate] = useState<ISODate | null>(null);
  const date = pickedDate ?? today;

  const classes = getDayClasses(data, date);

  const mark = (item: DayClass, status: AttendanceStatus | undefined) => {
    update(() => {
      if (status) saveLog(createLog(item, date, status));
      else if (item.log) deleteLog(item.log.id);
    });
  };

  return (
    <div className="mx-auto max-w-lg">
      <DateHeader
        date={date}
        today={today}
        onChange={(next) => setPickedDate(next === today ? null : next)}
        markedCount={classes.filter((c) => c.log).length}
        classCount={classes.length}
      />

      {classes.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-12 text-center ring-1 ring-zinc-200">
          <CalendarOff size={28} className="mx-auto mb-3 text-zinc-400" aria-hidden />
          <p className="font-medium">
            {data.slots.length === 0
              ? 'Your timetable is empty'
              : `No classes on ${DAY_NAMES[fromISODate(date).getDay()]}`}
          </p>
          {data.slots.length === 0 && (
            <a
              href="#timetable"
              className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white"
            >
              Set up timetable
            </a>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {classes.map((item) => (
            <ClassCard
              key={`${date} ${item.id}`}
              item={item}
              subjectLogs={data.logs.filter((l) => l.subjectId === item.subject.id)}
              onMark={(status) => mark(item, status)}
              onToggleAlarm={() => {
                const { slot } = item;
                if (slot) update(() => saveAlarm(slot.id, toggleAlarm(slot.alarm)));
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
