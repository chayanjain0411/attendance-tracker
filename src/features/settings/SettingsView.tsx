import { Download, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DeleteButton } from '../../components/ui/DeleteButton';
import { useAppData } from '../../hooks/useAppData';
import { formatDate, toISODate } from '../../lib/dates';
import {
  clearAppData,
  downloadBackup,
  parseBackup,
  saveAppData,
  seedSampleData,
  StorageError,
} from '../../lib/storage';
import type { AppData, BackupFile } from '../../types';

export function SettingsView() {
  const { data, update } = useAppData();
  const fileInput = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<BackupFile | null>(null);
  const [fileError, setFileError] = useState('');
  const [doneMessage, setDoneMessage] = useState('');
  // Changes after each reset, which closes that button's warning.
  const [resetCount, setResetCount] = useState(0);

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setBackup(null);
    setFileError('');
    setDoneMessage('');
    try {
      setBackup(parseBackup(await file.text()));
    } catch (error) {
      setFileError(error instanceof StorageError ? error.message : 'The file could not be read.');
    }
    input.value = ''; // so the same file can be chosen again
  };

  const restore = () => {
    if (!backup || !update(() => saveAppData(backup.data))) return;
    setBackup(null);
    setDoneMessage('Backup restored.');
  };

  const reset = (change: () => void, message: string) => {
    if (update(change)) setDoneMessage(message);
    setBackup(null);
    setResetCount((count) => count + 1);
  };

  const lossWarning = `This deletes ${describe(data)} from this device. Export a backup first if you want to keep them.`;

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Settings</h1>
      <div className="space-y-4">
        {doneMessage && (
          <p role="status" className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
            {doneMessage}
          </p>
        )}

        <Card title="Backup">
          <p className="text-sm text-zinc-600">
            Your data is saved only in this browser. Export a backup now and then, or to move to
            another device.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button onClick={downloadBackup}>
              <Download size={16} aria-hidden />
              Export backup
            </Button>
            <Button variant="secondary" onClick={() => fileInput.current?.click()}>
              <Upload size={16} aria-hidden />
              Import backup
            </Button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            className="hidden"
            aria-label="Backup file"
            onChange={(e) => void chooseFile(e)}
          />

          {fileError && (
            <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-900">
              Nothing was imported. {fileError}
            </p>
          )}

          {backup && (
            <div role="alert" className="rounded-2xl bg-zinc-100 p-4 text-sm">
              <p className="font-medium">
                Backup from {formatDate(toISODate(new Date(backup.exportedAt)))}
              </p>
              <p className="mt-1 text-zinc-700">
                It has {describe(backup.data)}. Importing replaces the {describe(data)} in the app
                now.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setBackup(null)}>
                  Cancel
                </Button>
                <Button onClick={restore}>Replace</Button>
              </div>
            </div>
          )}
        </Card>

        <Card title="Start over">
          <div key={resetCount} className="space-y-2">
            <DeleteButton
              label="Reset demo data"
              warning={`${lossWarning} The 3 sample subjects are then loaded.`}
              onDelete={() => reset(() => seedSampleData(true), 'Demo data loaded.')}
            />
            <DeleteButton
              label="Clear everything"
              warning={lossWarning}
              onDelete={() => reset(clearAppData, 'Everything was cleared.')}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}

function describe({ subjects, slots, logs }: AppData): string {
  const count = (value: number, one: string, many: string) =>
    `${value} ${value === 1 ? one : many}`;
  return [
    count(subjects.length, 'subject', 'subjects'),
    count(slots.length, 'weekly class', 'weekly classes'),
    count(logs.length, 'attendance mark', 'attendance marks'),
  ]
    .join(', ')
    .replace(/, ([^,]*)$/, ' and $1');
}
