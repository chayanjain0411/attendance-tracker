import type { AttendanceStats } from '../../lib/attendanceMath';

/** One line telling the student what they can miss or must attend. */
export function getVerdict(stats: AttendanceStats, target: number): string {
  const { currentPercentage, mustAttendStreak, remainingClasses, safeBunksRemaining } = stats;

  if (currentPercentage !== null && currentPercentage < target) {
    if (remainingClasses === 0) return `Finished below ${target}%`;
    if (mustAttendStreak > remainingClasses) {
      return `Can't reach ${target}% in the ${classes(remainingClasses)} left`;
    }
    return mustAttendStreak === 1
      ? `Must attend the next class to hit ${target}%`
      : `Must attend next ${classes(mustAttendStreak)} to hit ${target}%`;
  }
  if (remainingClasses === 0) {
    return currentPercentage === null ? 'No classes left to count' : `Finished at ${target}% or above`;
  }
  if (safeBunksRemaining === 0) return `Can't miss any more classes to finish ≥ ${target}%`;
  return `Can miss ${safeBunksRemaining} more ${safeBunksRemaining === 1 ? 'class' : 'classes'} and still finish ≥ ${target}%`;
}

function classes(count: number): string {
  return `${count} ${count === 1 ? 'class' : 'classes'}`;
}
