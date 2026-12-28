// Run with: npx tsx scripts/check-attendance.ts
import { calculateAttendance, formatPercentage } from '../src/lib/attendanceMath';
import type { AttendanceStatus } from '../src/types';

const logs = (counts: Partial<Record<AttendanceStatus, number>>) =>
  Object.entries(counts).flatMap(([status, count]) =>
    Array.from({ length: count }, () => ({ status: status as AttendanceStatus })),
  );

function check(name: string, actual: unknown, expected: unknown) {
  const ok = Object.is(actual, expected);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${actual}${ok ? '' : ` (expected ${expected})`}`);
  if (!ok) process.exitCode = 1;
}

const pass = calculateAttendance(logs({ present: 30, absent: 9 }));
check('30/39 percentage', formatPercentage(pass.currentPercentage), '76.92%');
check('30/39 status', pass.status, 'warning');
check('39 classes, min required', pass.minRequiredFor75, 30);

const fail = calculateAttendance(logs({ present: 29, absent: 10 }));
check('29/39 percentage', formatPercentage(fail.currentPercentage), '74.36%');
check('29/39 status', fail.status, 'danger');

const cancelled = calculateAttendance(logs({ cancelled: 3 }));
check('3 cancelled, effective total', cancelled.effectiveTotal, 36);
check('3 cancelled, min required', cancelled.minRequiredFor75, 27);
check('3 cancelled, can miss', cancelled.maxCanMissTotal, 9);

const mixed = calculateAttendance(logs({ prof_absent: 1, cancelled: 1, holiday: 1 }));
check('1 of each uncounted state, effective total', mixed.effectiveTotal, 36);

const empty = calculateAttendance([]);
check('no classes yet, percentage', empty.currentPercentage, null);
check('no classes yet, safe bunks', empty.safeBunksRemaining, 9);

const behind = calculateAttendance(logs({ present: 5, absent: 5 }));
check('5/10, classes in a row to reach 75%', behind.mustAttendStreak, 10);
check('5/10, safe bunks', behind.safeBunksRemaining, 4);

check('exactly 75% status', calculateAttendance(logs({ present: 3, absent: 1 })).status, 'warning');
check('exactly 80% status', calculateAttendance(logs({ present: 4, absent: 1 })).status, 'safe');
