import type { ReactNode } from 'react';
import type { AttendanceHealth } from '../lib/attendanceMath';

const HEALTH: Record<AttendanceHealth, { label: string; className: string }> = {
  safe: { label: 'Safe', className: 'bg-emerald-50 text-emerald-800' },
  warning: { label: 'Warning', className: 'bg-amber-50 text-amber-900' },
  danger: { label: 'Danger', className: 'bg-rose-50 text-rose-800' },
};

interface HealthBadgeProps {
  status: AttendanceHealth;
  /** Shown after the status name */
  children?: ReactNode;
}

export function HealthBadge({ status, children }: HealthBadgeProps) {
  const { label, className } = HEALTH[status];
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${className}`}
    >
      {label} {children}
    </span>
  );
}
