import { CalendarPlus, Download, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Field, inputClass } from '../../components/ui/Field';
import { downloadCalendar } from '../../lib/calendarExport';
import { toISODate } from '../../lib/dates';
import {
  applyTimetable,
  downloadCsvTemplate,
  parseTimetableCsv,
  readCsvFile,
  type TimetableImport,
} from '../../lib/timetableCsv';
import type { AppData } from '../../types';

interface ImportExportProps {
  data: AppData;
  update: (change: () => void) => boolean;
  onImported: () => void;
}

export function ImportExport({ data, update, onImported }: ImportExportProps) {
  return (
    <div className="space-y-4">
      <CalendarCard data={data} />
      <CsvCard data={data} update={update} onImported={onImported} />
    </div>
  );
}

function CalendarCard({ data }: { data: AppData }) {
  const [today] = useState(() => toISODate(new Date()));
  const [until, setUntil] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 16 * 7);
    return toISODate(date);
  });
  const alarmCount = data.slots.filter((s) => s.alarm.enabled).length;

  return (
    <Card title="Add alarms to your calendar">
      <p className="text-sm text-zinc-600">
        Downloads a weekly repeating event for each class with its alarm on. Your calendar then
        reminds you even when this app is closed.
      </p>
      <Field label="Last day of classes">
        <input
          className={inputClass}
          type="date"
          min={today}
          value={until}
          onChange={(e) => setUntil(e.target.value)}
        />
      </Field>
      <Button
        className="w-full"
        disabled={alarmCount === 0 || until < today}
        onClick={() => downloadCalendar(data.subjects, data.slots, until)}
      >
        <CalendarPlus size={16} aria-hidden />
        {alarmCount === 0
          ? 'Turn on an alarm first'
          : `Download .ics (${alarmCount} ${alarmCount === 1 ? 'class' : 'classes'})`}
      </Button>
      <details className="text-sm text-zinc-600">
        <summary className="cursor-pointer py-2 font-medium text-zinc-900">
          How to add the file
        </summary>
        <div className="space-y-3 pt-1">
          <p>
            <strong className="text-zinc-900">Apple Calendar:</strong> open the downloaded file and
            add all the events. Then open one and check that its alert is set.
          </p>
          <p>
            <strong className="text-zinc-900">Google Calendar:</strong> import it at
            calendar.google.com on a computer, under Settings, then Import &amp; export. It then
            shows up on your phone.
          </p>
          <p>
            Google can ignore the alarm times in the file. To be safe, create a separate calendar
            for classes, set its default event notification first, then import into that calendar.
          </p>
          <p>If your timetable changes, delete the old events before adding a new file.</p>
        </div>
      </details>
    </Card>
  );
}

function CsvCard({ data, update, onImported }: ImportExportProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<TimetableImport | null>(null);

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      setResult(parseTimetableCsv(await readCsvFile(file), data));
    } catch {
      setResult({ subjects: [], slots: [], duplicates: 0, errors: ['The file could not be read.'] });
    }
    input.value = ''; // so the same file can be chosen again after fixing it
  };

  const confirm = () => {
    if (result && update(() => applyTimetable(result))) onImported();
  };

  return (
    <Card title="Import a timetable">
      <p className="text-sm text-zinc-600">
        Fill in the template in Excel or Google Sheets, save it as CSV, then upload it here. It adds
        to your timetable and leaves your existing classes as they are.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" onClick={downloadCsvTemplate}>
          <Download size={16} aria-hidden />
          Download template
        </Button>
        <Button variant="secondary" onClick={() => fileInput.current?.click()}>
          <Upload size={16} aria-hidden />
          Upload CSV
        </Button>
      </div>
      <input
        ref={fileInput}
        type="file"
        // Android often labels CSV files with one of these other types.
        accept=".csv,text/csv,text/plain,application/vnd.ms-excel,text/comma-separated-values"
        className="hidden"
        aria-label="Timetable CSV file"
        onChange={(e) => void chooseFile(e)}
      />

      {result && result.errors.length > 0 && (
        <div ref={scrollIntoView} role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-900">
          <p className="font-medium">Nothing was imported. Fix this and upload again:</p>
          <ul className="mt-2 space-y-1">
            {result.errors.slice(0, 5).map((error) => (
              <li key={error} className="break-words">
                {error}
              </li>
            ))}
          </ul>
          {result.errors.length > 5 && (
            <p className="mt-2">And {result.errors.length - 5} more.</p>
          )}
        </div>
      )}

      {result && result.errors.length === 0 && (
        <div ref={scrollIntoView} role="status" className="rounded-2xl bg-zinc-100 p-4 text-sm">
          <p className="font-medium">
            {result.slots.length === 0
              ? 'All of these classes are already in your timetable.'
              : `Found ${count(result.slots.length, 'new class', 'new classes')} and ${count(result.subjects.length, 'new subject', 'new subjects')}.`}
          </p>
          {result.slots.length > 0 && result.duplicates > 0 && (
            <p className="mt-1 text-zinc-600">
              {count(result.duplicates, 'duplicate class', 'duplicate classes')} will be skipped.
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setResult(null)}>
              {result.slots.length === 0 ? 'OK' : 'Cancel'}
            </Button>
            {result.slots.length > 0 && (
              <Button className="flex-1" onClick={confirm}>
                Add to timetable
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

/** Brings the outcome into view, since it appears below the upload button. */
function scrollIntoView(element: HTMLElement | null) {
  element?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function count(value: number, one: string, many: string): string {
  return `${value} ${value === 1 ? one : many}`;
}
