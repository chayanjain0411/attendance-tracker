import { fromISODate } from '../../lib/dates';
import { createId } from '../../lib/storage';
import type {
  AppData,
  AttendanceLog,
  AttendanceStatus,
  ClassSlot,
  ID,
  ISODate,
  Subject,
  TimeHHmm,
} from '../../types';

/** One class on one date: from the timetable, from a saved log, or both. */
export interface DayClass {
  id: ID;
  subject: Subject;
  /** Missing if the class was deleted from the timetable after it was marked */
  slot?: ClassSlot;
  /** Missing until the class is marked */
  log?: AttendanceLog;
  /** A marked class keeps the times and professor it had when it was marked. */
  startTime: TimeHHmm;
  endTime: TimeHHmm;
  profName?: string;
}

/**
 * The timetable's classes for that weekday, earliest first. Also includes classes marked on
 * that date and since moved or deleted: they still count, so they must stay editable.
 */
export function getDayClasses({ subjects, slots, logs }: AppData, date: ISODate): DayClass[] {
  const weekday = fromISODate(date).getDay();
  const dayLogs = logs.filter((l) => l.date === date);
  const daySlots = slots.filter(
    (s) => s.day === weekday || dayLogs.some((l) => l.slotId === s.id),
  );

  const classes: DayClass[] = [];
  const addClass = (
    id: ID,
    source: ClassSlot | AttendanceLog,
    slot?: ClassSlot,
    log?: AttendanceLog,
  ) => {
    const subject = subjects.find((s) => s.id === source.subjectId);
    if (!subject) return;
    const { startTime, endTime, profName } = source;
    classes.push({ id, subject, slot, log, startTime, endTime, profName });
  };

  for (const slot of daySlots) {
    const log = dayLogs.find((l) => l.slotId === slot.id);
    addClass(slot.id, log ?? slot, slot, log);
  }
  for (const log of dayLogs) {
    if (log.slotId === null) addClass(log.id, log, undefined, log);
  }

  return classes.sort((a, b) => a.startTime.localeCompare(b.startTime));
}

/** The log to save when a class is marked, keeping the details of an earlier mark. */
export function createLog(
  { subject, slot, log, startTime, endTime, profName }: DayClass,
  date: ISODate,
  status: AttendanceStatus,
): AttendanceLog {
  const now = new Date().toISOString();
  if (log) return { ...log, status, updatedAt: now };
  return {
    id: createId(),
    subjectId: subject.id,
    slotId: slot?.id ?? null,
    date,
    startTime,
    endTime,
    profName,
    status,
    createdAt: now,
    updatedAt: now,
  };
}
