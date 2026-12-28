import type { ReactNode } from 'react';

/** 16px text stops iPhones from zooming in when a field is tapped. */
export const inputClass =
  'block min-h-11 w-full min-w-0 appearance-none rounded-xl border border-zinc-300 bg-white px-3 text-base text-zinc-900 placeholder:text-zinc-500';

interface FieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
}

export function Field({ label, hint, children }: FieldProps) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-sm font-medium text-zinc-700">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-zinc-500">{hint}</span>}
    </label>
  );
}
