import { CalendarCheck, CalendarDays, ChartColumn, Settings } from 'lucide-react';
import { useEffect } from 'react';
import { NavBar } from './components/layout/NavBar';
import { SettingsView } from './features/settings/SettingsView';
import { StatsView } from './features/subjects/StatsView';
import { AlarmBanner } from './features/timetable/AlarmBanner';
import { TimetableManager } from './features/timetable/TimetableManager';
import { TodayView } from './features/today/TodayView';
import { useAppData } from './hooks/useAppData';
import { useHash } from './hooks/useHash';
import { AppDataProvider } from './store/AppDataProvider';

const VIEWS = [
  { id: 'today', label: 'Today', icon: CalendarCheck, View: TodayView },
  { id: 'stats', label: 'Stats', icon: ChartColumn, View: StatsView },
  { id: 'timetable', label: 'Timetable', icon: CalendarDays, View: TimetableManager },
  { id: 'settings', label: 'Settings', icon: Settings, View: SettingsView },
] as const;

export default function App() {
  return (
    <AppDataProvider>
      <AppShell />
    </AppDataProvider>
  );
}

function AppShell() {
  const { error } = useAppData();
  const hash = useHash();
  const { id, View } = VIEWS.find((view) => view.id === hash) ?? VIEWS[0];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-900 md:pl-[calc(13rem+env(safe-area-inset-left))]">
      <AlarmBanner />
      <main className="pt-[max(1.25rem,env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] md:px-8 md:pt-8 md:pb-10">
        {error && (
          <p
            role="alert"
            className="mx-auto mb-4 max-w-lg rounded-2xl bg-red-50 p-4 text-sm text-red-900"
          >
            {error}
          </p>
        )}
        <View />
      </main>
      <NavBar items={VIEWS} currentId={id} />
    </div>
  );
}
