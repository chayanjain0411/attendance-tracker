import type { ClassSlot, ID, Subject } from '../types';

const COLORS = [
  '#6366f1',
  '#f97316',
  '#10b981',
  '#ec4899',
  '#0ea5e9',
  '#eab308',
  '#8b5cf6',
  '#ef4444',
];

/** The palette color used by the fewest subjects. */
export function nextSubjectColor(subjects: readonly Subject[]): string {
  const uses = (color: string) => subjects.filter((s) => s.color === color).length;
  return COLORS.reduce((best, color) => (uses(color) < uses(best) ? color : best));
}

/** Everyone who teaches the subject, without repeats or blanks. */
export function getProfNames(slots: readonly ClassSlot[], subjectId: ID): string[] {
  const names = slots.filter((s) => s.subjectId === subjectId).map((s) => s.profName);
  return [...new Set(names)].filter(Boolean);
}
