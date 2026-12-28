import { BellRing } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Sheet } from '../../components/ui/Sheet';
import { Toggle } from '../../components/ui/Toggle';
import {
  describeLeadTime,
  getNotificationStatus,
  LEAD_TIMES,
  testAlarm,
  type RingResult,
} from '../../lib/alarmManager';
import { DAY_NAMES, formatTime } from '../../lib/dates';
import type { AlarmConfig, ClassSlot, Subject } from '../../types';

interface AlarmSheetProps {
  slot: ClassSlot;
  subject: Subject;
  onChange: (changes: Partial<AlarmConfig>) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function AlarmSheet({ slot, subject, onChange, onDelete, onClose }: AlarmSheetProps) {
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState('');
  const { enabled, minutesBefore } = slot.alarm;
  // Includes a time that came from a CSV file and isn't one of the usual choices.
  const leadTimes = [...new Set([...LEAD_TIMES, minutesBefore])].sort((a, b) => a - b);

  const runTest = async () => {
    setTesting(true);
    setTestMessage('');
    setTestMessage(describeResult(await testAlarm({ slot, subject })));
    setTesting(false);
  };

  return (
    <Sheet title="Class alarm" onClose={onClose}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium break-words">{subject.name}</p>
          <p className="text-sm text-zinc-500">
            {DAY_NAMES[slot.day]}, {formatTime(slot.startTime)}
          </p>
        </div>
        <Toggle
          label="Alarm"
          checked={enabled}
          onChange={(checked) => onChange({ enabled: checked })}
        />
      </div>

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-medium text-zinc-700">Ring</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {leadTimes.map((minutes) => (
            <label
              key={minutes}
              className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl text-sm ring-1 ring-zinc-300 ring-inset has-checked:bg-zinc-900 has-checked:font-medium has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
            >
              <input
                type="radio"
                name="lead-time"
                className="sr-only"
                checked={minutes === minutesBefore}
                onChange={() => onChange({ minutesBefore: minutes })}
              />
              {describeLeadTime(minutes)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button variant="dangerText" onClick={onDelete}>
          Delete alarm
        </Button>
        <Button variant="secondary" onClick={() => void runTest()} disabled={testing}>
          <BellRing size={16} aria-hidden />
          Test alarm
        </Button>
      </div>
      <p role="status" className="mt-3 text-sm text-zinc-600 empty:hidden">
        {testMessage}
      </p>
    </Sheet>
  );
}

function describeResult({ soundPlayed, notificationShown }: RingResult): string {
  const sound = soundPlayed
    ? "Chime played. If you didn't hear it, check your volume and silent mode."
    : 'The browser blocked the chime. Tap the page and try again.';
  if (notificationShown) return `${sound} Notification sent.`;
  const reasons = {
    denied: 'Notifications are blocked. Allow them for this site in your browser settings.',
    default: 'Notifications are not allowed yet.',
    unsupported: 'This browser does not support notifications here. Use the calendar export.',
    granted: 'The notification could not be shown.',
  };
  return `${sound} ${reasons[getNotificationStatus()]}`;
}
