import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

interface NavBarProps {
  items: readonly NavItem[];
  currentId: string;
}

/** Along the bottom on phones, down the left side on larger screens. */
export function NavBar({ items, currentId }: NavBarProps) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-[calc(13rem+env(safe-area-inset-left))] md:border-t-0 md:border-r md:overflow-y-auto md:p-3 md:pl-[calc(0.75rem+env(safe-area-inset-left))]"
    >
      <p className="mb-4 hidden px-3 pt-3 font-semibold md:block">Attendance</p>
      <ul className="mx-auto flex max-w-lg md:block md:space-y-1">
        {items.map(({ id, label, icon: Icon }) => (
          <li key={id} className="flex-1">
            <a
              href={`#${id}`}
              aria-current={id === currentId ? 'page' : undefined}
              className="flex min-h-14 touch-manipulation flex-col items-center justify-center gap-0.5 text-xs font-medium text-zinc-500 aria-[current]:text-zinc-900 md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-sm md:hover:bg-zinc-50 md:aria-[current]:bg-zinc-100"
            >
              <Icon size={20} strokeWidth={id === currentId ? 2.5 : 2} aria-hidden />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
