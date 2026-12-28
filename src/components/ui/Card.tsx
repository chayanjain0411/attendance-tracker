import type { ReactNode } from 'react';

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-zinc-200">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}
