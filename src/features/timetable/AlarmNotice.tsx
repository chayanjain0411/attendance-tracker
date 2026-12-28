import { ChevronDown, Info } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { getNotificationStatus, requestNotificationPermission } from '../../lib/alarmManager';

interface AlarmNoticeProps {
  onOpenCalendar: () => void;
}

export function AlarmNotice({ onOpenCalendar }: AlarmNoticeProps) {
  const [permission, setPermission] = useState(getNotificationStatus);

  return (
    <details className="group mb-6 rounded-2xl bg-amber-50 text-sm text-amber-950">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <Info size={18} className="shrink-0" aria-hidden />
        <span className="flex-1 font-medium">In-app alarms only ring while this app is open</span>
        <ChevronDown
          size={18}
          className="shrink-0 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="space-y-3 px-4 pb-4">
        <p>
          If you switch tabs or apps, the browser may ring an alarm a minute or more late. If your
          phone locks or you close the app, it may not ring at all. After reloading, tap the page
          once so the chime can play.
        </p>
        <p>For alarms you can rely on, add your classes to your phone's calendar.</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={onOpenCalendar}>Calendar export</Button>
          {permission === 'default' && (
            <Button
              variant="secondary"
              onClick={() => void requestNotificationPermission().then(setPermission)}
            >
              Allow notifications
            </Button>
          )}
        </div>
      </div>
    </details>
  );
}
