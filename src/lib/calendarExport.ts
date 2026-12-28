import type { ClassSlot, ISODate, Subject } from '../types';
import { atTime, toISODate } from './dates';
import { downloadFile } from './download';

const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/**
 * Builds a weekly repeating event, with a reminder, for every slot whose alarm is on.
 * `until` is the last date a class can fall on.
 */
export function buildCalendar(
  subjects: readonly Subject[],
  slots: readonly ClassSlot[],
  until: ISODate,
  now = new Date(),
): string {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const lastMoment = new Date(`${until}T23:59:59`);

  const events = slots.flatMap((slot) => {
    const subject = subjects.find((s) => s.id === slot.subjectId);
    if (!slot.alarm.enabled || !subject) return [];

    const daysAhead = [0, 1, 2, 3, 4, 5, 6, 7].find((offset) => {
      const start = atTime(now, offset, slot.startTime);
      return start.getDay() === slot.day && start > now;
    })!;
    const start = atTime(now, daysAhead, slot.startTime);
    if (start > lastMoment) return [];

    return [
      'BEGIN:VEVENT',
      // A stable id lets calendars update the event, not duplicate it, on a later import.
      `UID:${slot.id}@attendance-tracker`,
      `DTSTAMP:${utc(now)}`,
      `SEQUENCE:${Math.floor(now.getTime() / 60_000)}`,
      `DTSTART;TZID=${timeZone}:${local(start)}`,
      `DTEND;TZID=${timeZone}:${local(atTime(now, daysAhead, slot.endTime))}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${ICS_DAYS[slot.day]};UNTIL=${utc(lastMoment)}`,
      `SUMMARY:${escapeText(subject.name)}`,
      ...(slot.room ? [`LOCATION:${escapeText(slot.room)}`] : []),
      ...(slot.profName ? [`DESCRIPTION:${escapeText(slot.profName)}`] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(subject.name)}`,
      `TRIGGER:-PT${slot.alarm.minutesBefore}M`,
      'END:VALARM',
      'END:VEVENT',
    ];
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Attendance Tracker//Timetable//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Class timetable',
    `X-WR-TIMEZONE:${timeZone}`,
    ...buildTimeZone(timeZone, now, lastMoment),
    ...events,
    'END:VCALENDAR',
  ]
    .map((line) => `${foldLine(line)}\r\n`)
    .join('');
}

export function downloadCalendar(
  subjects: readonly Subject[],
  slots: readonly ClassSlot[],
  until: ISODate,
): void {
  downloadFile(
    `class-alarms-${toISODate(new Date())}.ics`,
    buildCalendar(subjects, slots, until),
    'text/calendar;charset=utf-8',
  );
}

/** Describes the device's time zone, including any clock change during the semester. */
function buildTimeZone(timeZone: string, from: Date, to: Date): string[] {
  const winterOffset = -Math.max(
    new Date(from.getFullYear(), 0, 1).getTimezoneOffset(),
    new Date(from.getFullYear(), 6, 1).getTimezoneOffset(),
  );
  const period = (localStart: string, before: number, after: number) => {
    const type = after > winterOffset ? 'DAYLIGHT' : 'STANDARD';
    return [
      `BEGIN:${type}`,
      `DTSTART:${localStart}`,
      `TZOFFSETFROM:${formatOffset(before)}`,
      `TZOFFSETTO:${formatOffset(after)}`,
      `END:${type}`,
    ];
  };

  let offset = -from.getTimezoneOffset();
  const lines = period('19700101T000000', offset, offset);
  for (let time = from.getTime(); time < to.getTime(); time += 60_000 * 15) {
    const next = new Date(Math.ceil(time / 900_000) * 900_000);
    const nextOffset = -next.getTimezoneOffset();
    if (nextOffset === offset) continue;
    // The change is written in the clock time that was in use just before it.
    const clockBefore = new Date(next.getTime() + offset * 60_000);
    lines.push(...period(utc(clockBefore).slice(0, -1), offset, nextOffset));
    offset = nextOffset;
  }
  return ['BEGIN:VTIMEZONE', `TZID:${timeZone}`, ...lines, 'END:VTIMEZONE'];
}

/** 330 -> "+0530" */
function formatOffset(minutes: number): string {
  const size = Math.abs(minutes);
  const hours = String(Math.floor(size / 60)).padStart(2, '0');
  return `${minutes < 0 ? '-' : '+'}${hours}${String(size % 60).padStart(2, '0')}`;
}

function utc(date: Date): string {
  return `${date.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
}

function local(date: Date): string {
  const time = [date.getHours(), date.getMinutes(), 0]
    .map((part) => String(part).padStart(2, '0'))
    .join('');
  return `${toISODate(date).replaceAll('-', '')}T${time}`;
}

function escapeText(value: string): string {
  return value.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');
}

/** Calendar files limit lines to 75 bytes; longer ones continue after a space. */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  let result = '';
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += character;
    bytes += size;
  }
  return result;
}
