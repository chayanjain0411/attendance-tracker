import { DEFAULT_TARGET_PERCENTAGE, DEFAULT_TOTAL_CLASSES } from '../constants';
import type { AttendanceLog } from '../types';

export type AttendanceHealth = 'safe' | 'warning' | 'danger';

/** "warning" covers this many percentage points above the target (75% to under 80%). */
export const WARNING_BAND = 5;

export interface AttendanceStats {
  presentCount: number;
  absentCount: number;
  /** prof_absent + cancelled + holiday */
  nonCountedCount: number;
  /** present + absent */
  classesHappened: number;
  /** totalExpectedClasses - nonCountedCount, never below 0 */
  effectiveTotal: number;
  /** Classes still to come this semester, never below 0 */
  remainingClasses: number;
  /** Unrounded, or null when no class has happened yet. Format with formatPercentage(). */
  currentPercentage: number | null;
  minRequiredFor75: number;
  maxCanMissTotal: number;
  /** How many of the remaining classes can be missed while still finishing on target */
  safeBunksRemaining: number;
  /**
   * Consecutive classes to attend to get back to the target; 0 if already there.
   * When this is larger than remainingClasses, the target is out of reach this semester.
   * Infinity if the target is 100% and a class has been missed.
   */
  mustAttendStreak: number;
  status: AttendanceHealth;
}

/**
 * Pass the logs of ONE subject.
 * The "75" fields use targetPercentage, so they follow a subject's own target if it was edited.
 */
export function calculateAttendance(
  logs: readonly Pick<AttendanceLog, 'status'>[],
  totalExpectedClasses: number = DEFAULT_TOTAL_CLASSES,
  targetPercentage: number = DEFAULT_TARGET_PERCENTAGE,
): AttendanceStats {
  let presentCount = 0;
  let absentCount = 0;
  let nonCountedCount = 0;

  for (const { status } of logs) {
    if (status === 'present') presentCount++;
    else if (status === 'absent') absentCount++;
    else nonCountedCount++;
  }

  const classesHappened = presentCount + absentCount;
  const effectiveTotal = Math.max(0, totalExpectedClasses - nonCountedCount);
  const remainingClasses = Math.max(0, effectiveTotal - classesHappened);

  const currentPercentage =
    classesHappened === 0 ? null : (presentCount * 100) / classesHappened;

  // Multiply before dividing: whole numbers stay exact, so ceil() never rounds up by mistake.
  const minRequiredFor75 = Math.ceil((effectiveTotal * targetPercentage) / 100);
  const maxCanMissTotal = effectiveTotal - minRequiredFor75;
  const safeBunksRemaining = Math.min(
    remainingClasses,
    Math.max(0, maxCanMissTotal - absentCount),
  );

  return {
    presentCount,
    absentCount,
    nonCountedCount,
    classesHappened,
    effectiveTotal,
    remainingClasses,
    currentPercentage,
    minRequiredFor75,
    maxCanMissTotal,
    safeBunksRemaining,
    mustAttendStreak: getMustAttendStreak(presentCount, classesHappened, targetPercentage),
    status: getStatus(currentPercentage, targetPercentage),
  };
}

/** 76.923 -> "76.92%". Shows a dash before the first class. */
export function formatPercentage(value: number | null, decimals = 2): string {
  return value === null ? '–' : `${value.toFixed(decimals)}%`;
}

// Smallest n where (present + n) / (happened + n) reaches the target.
function getMustAttendStreak(present: number, happened: number, target: number): number {
  const shortfall = target * happened - 100 * present;
  if (shortfall <= 0) return 0;
  if (target >= 100) return Infinity;
  return Math.ceil(shortfall / (100 - target));
}

// Uses the unrounded percentage, so 74.99% is never treated as 75%.
function getStatus(percentage: number | null, target: number): AttendanceHealth {
  if (percentage === null) return 'safe';
  if (percentage < target) return 'danger';
  // Capped at 100 so that full attendance is always safe, even with a target above 95%.
  return percentage < Math.min(100, target + WARNING_BAND) ? 'warning' : 'safe';
}
