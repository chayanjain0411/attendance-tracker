import type { AttendanceStatus } from '../types';

/** The five states in display order, with their highlight colors. */
export const ATTENDANCE_OPTIONS: readonly {
  status: AttendanceStatus;
  label: string;
  colors: string;
}[] = [
  { status: 'present', label: 'Present', colors: 'bg-emerald-700 text-white' },
  { status: 'absent', label: 'Absent', colors: 'bg-rose-600 text-white' },
  { status: 'prof_absent', label: 'Prof Absent', colors: 'bg-amber-300 text-amber-950' },
  { status: 'cancelled', label: 'Cancelled', colors: 'bg-slate-600 text-white' },
  { status: 'holiday', label: 'Holiday', colors: 'bg-slate-600 text-white' },
];
