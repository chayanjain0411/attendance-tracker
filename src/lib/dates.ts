import type { DayOfWeek, ISODate, TimeHHmm } from '../types';

/** Indexed by DayOfWeek (0 = Sunday). */
export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/** Monday first, for display. */
export const WEEK_ORDER: readonly DayOfWeek[] = [1, 2, 3, 4, 5, 6, 0];

/** The local calendar date, e.g. "2026-12-28". */
export function toISODate(date: Date): ISODate {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Midday on that local date, which exists even on days when the clocks change. */
export function fromISODate(date: ISODate): Date {
  return new Date(`${date}T12:00:00`);
}

export function addDays(date: ISODate, days: number): ISODate {
  return toISODate(atTime(fromISODate(date), days, '12:00'));
}

/** The given local time on the day that is dayOffset days after base. */
export function atTime(base: Date, dayOffset: number, time: TimeHHmm): Date {
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + dayOffset,
    hours,
    minutes,
  );
}

/** "Mon, 28 Dec 2026", following the device's language settings. */
export function formatDate(date: ISODate): string {
  return fromISODate(date).toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** "14:00" -> "2:00 PM" or "14:00", following the device's language settings. */
export function formatTime(time: TimeHHmm): string {
  return atTime(new Date(), 0, time).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}
