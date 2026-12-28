import type { ButtonHTMLAttributes } from 'react';

const VARIANTS = {
  primary: 'bg-zinc-900 text-white active:bg-zinc-700',
  secondary: 'bg-white text-zinc-900 ring-1 ring-inset ring-zinc-300 active:bg-zinc-100',
  danger: 'bg-red-600 text-white active:bg-red-700',
  dangerText: 'text-red-700 active:bg-red-50',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
