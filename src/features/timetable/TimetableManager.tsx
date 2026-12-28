import { Bell, BellOff, BellPlus, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { SubjectDot } from '../../components/ui/SubjectDot';
import { Toggle } from '../../components/ui/Toggle';
import { useAppData } from '../../hooks/useAppData';
import { DELETED_ALARM, describeLeadTime, isAlarmDeleted, toggleAlarm } from '../../lib/alarmManager';
import { DAY_NAMES, formatTime, WEEK_ORDER } from '../../lib/dates';
import {
  deleteSlot,
  deleteSubject,
  saveAlarm,
  saveSlot,
  saveSubject,
  seedSampleData,
} from '../../lib/storage';
import { getProfNames } from '../../lib/subjects';
import type { AlarmConfig, ClassSlot, ID, Subject } from '../../types';
import { AlarmNotice } from './AlarmNotice';
import { AlarmSheet } from './AlarmSheet';
import { ImportExport } from './ImportExport';
import { SlotForm } from './SlotForm';
import { SubjectForm } from './SubjectForm';

const TABS = [
  { id: 'classes', label: 'Classes' },
  { id: 'subjects', label: 'Subjects' },
  { id: 'files', label: 'Import & export' },
] as const;
type Tab = (typeof TABS)[number]['id'];

type OpenSheet =
  | { type: 'subject'; subject?: Subject }
  | { type: 'slot'; slot?: ClassSlot; subjectId?: ID }
  | { type: 'alarm'; slotId: ID };

export function TimetableManager() {
  const { data, update } = useAppData();
  const [tab, setTab] = useState<Tab>('classes');
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  // Professors are saved on classes. This holds the name until a new subject's first class.
  const [pendingProfs, setPendingProfs] = useState<Record<ID, string>>({});

  const { subjects, slots } = data;
  const close = () => setSheet(null);
  const saveAndClose = (change: () => void) => {
    if (update(change)) close();
  };

  const getProfName = (subjectId: ID) =>
    slots.findLast((s) => s.subjectId === subjectId)?.profName ?? pendingProfs[subjectId] ?? '';

  const handleSaveSubject = (subject: Subject, profName: string | undefined) => {
    const isNew = !subjects.some((s) => s.id === subject.id);
    const saved = update(() => {
      saveSubject(subject);
      if (profName === undefined) return;
      for (const slot of slots) {
        if (slot.subjectId === subject.id) saveSlot({ ...slot, profName });
      }
    });
    if (!saved) return;
    if (profName !== undefined) {
      setPendingProfs((current) => ({ ...current, [subject.id]: profName }));
    }
    setSheet(isNew ? { type: 'slot', subjectId: subject.id } : null);
  };

  const add = () =>
    setSheet({ type: tab === 'subjects' || subjects.length === 0 ? 'subject' : 'slot' });

  const alarmSlot = sheet?.type === 'alarm' && slots.find((s) => s.id === sheet.slotId);
  const alarmSubject = alarmSlot && subjects.find((s) => s.id === alarmSlot.subjectId);

  return (
    <div className="mx-auto max-w-lg">
      <header className="mb-4 flex min-h-11 items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Timetable</h1>
        {tab !== 'files' && (
          <Button onClick={add}>
            <Plus size={18} aria-hidden />
            {tab === 'subjects' || subjects.length === 0 ? 'Add subject' : 'Add class'}
          </Button>
        )}
      </header>

      <nav aria-label="Timetable sections" className="mb-5 flex rounded-xl bg-zinc-200/70 p-1">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
            className="min-h-10 flex-auto rounded-lg px-2 text-sm font-medium text-zinc-600 aria-[current]:bg-white aria-[current]:text-zinc-900 aria-[current]:shadow-sm"
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'classes' && (
        <>
          {slots.length > 0 && <AlarmNotice onOpenCalendar={() => setTab('files')} />}
          {slots.length === 0 && (
            <EmptyState
              text={
                subjects.length === 0
                  ? 'Add your first subject, or upload your whole timetable as a CSV file.'
                  : 'No classes yet. Add one, or upload your timetable as a CSV file.'
              }
              onUpload={() => setTab('files')}
              onSample={
                subjects.length === 0 ? () => update(() => seedSampleData()) : undefined
              }
            />
          )}
          {WEEK_ORDER.map((day) => {
            const daySlots = slots
              .filter((s) => s.day === day)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            if (daySlots.length === 0) return null;
            return (
              <section key={day} className="mb-6">
                <h2 className="mb-2 text-sm font-medium text-zinc-600">{DAY_NAMES[day]}</h2>
                <ul className="space-y-2">
                  {daySlots.map((slot) => (
                    <SlotCard
                      key={slot.id}
                      slot={slot}
                      subject={subjects.find((s) => s.id === slot.subjectId)}
                      onEdit={() => setSheet({ type: 'slot', slot })}
                      onOpenAlarm={() => setSheet({ type: 'alarm', slotId: slot.id })}
                      onAlarmChange={(changes) => update(() => saveAlarm(slot.id, changes))}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </>
      )}

      {tab === 'subjects' && (
        <>
          {subjects.length === 0 && (
            <p className="py-12 text-center text-zinc-600">No subjects yet.</p>
          )}
          <ul className="space-y-2">
            {subjects.map((subject) => (
              <li key={subject.id}>
                <button
                  type="button"
                  onClick={() => setSheet({ type: 'subject', subject })}
                  className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-zinc-200 active:bg-zinc-50"
                >
                  <SubjectDot color={subject.color} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium break-words">{subject.name}</span>
                    <span className="block text-sm break-words text-zinc-500">
                      {[getProfNames(slots, subject.id).join(', '), `${subject.totalExpectedClasses} classes`]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-zinc-400" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === 'files' && (
        <ImportExport data={data} update={update} onImported={() => setTab('classes')} />
      )}

      {sheet?.type === 'subject' && (
        <SubjectForm
          key="subject"
          subject={sheet.subject}
          data={data}
          pendingProfName={sheet.subject && pendingProfs[sheet.subject.id]}
          onSave={handleSaveSubject}
          onDelete={(subject) => saveAndClose(() => deleteSubject(subject.id))}
          onClose={close}
        />
      )}
      {sheet?.type === 'slot' && (
        <SlotForm
          key="slot"
          slot={sheet.slot}
          subjects={subjects}
          subjectId={sheet.subjectId}
          getProfName={getProfName}
          onSave={(slot) => saveAndClose(() => saveSlot(slot))}
          onDelete={(slot) => saveAndClose(() => deleteSlot(slot.id))}
          onClose={close}
        />
      )}
      {alarmSlot && alarmSubject && (
        <AlarmSheet
          slot={alarmSlot}
          subject={alarmSubject}
          onChange={(changes) => update(() => saveAlarm(alarmSlot.id, changes))}
          onDelete={() => saveAndClose(() => saveAlarm(alarmSlot.id, DELETED_ALARM))}
          onClose={close}
        />
      )}
    </div>
  );
}

interface SlotCardProps {
  slot: ClassSlot;
  subject?: Subject;
  onEdit: () => void;
  onOpenAlarm: () => void;
  onAlarmChange: (changes: Partial<AlarmConfig>) => void;
}

function SlotCard({ slot, subject, onEdit, onOpenAlarm, onAlarmChange }: SlotCardProps) {
  if (!subject) return null;
  const { alarm } = slot;
  const AlarmIcon = alarm.enabled ? Bell : BellOff;
  const label = `${subject.name}, ${DAY_NAMES[slot.day]} ${formatTime(slot.startTime)}`;

  return (
    <li className="rounded-2xl bg-white ring-1 ring-zinc-200">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${label}`}
        className="flex w-full items-start gap-3 rounded-t-2xl px-4 pt-4 pb-2 text-left active:bg-zinc-50"
      >
        <span className="pt-1.5">
          <SubjectDot color={subject.color} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium break-words">{subject.name}</span>
          <span className="block text-sm text-zinc-600 tabular-nums">
            {formatTime(slot.startTime)} to {formatTime(slot.endTime)}
          </span>
          <span className="block text-sm break-words text-zinc-500 empty:hidden">
            {[slot.room, slot.profName].filter(Boolean).join(' · ')}
          </span>
        </span>
      </button>
      <div className="flex min-h-12 items-center justify-between pr-2 pb-1 pl-8">
        {isAlarmDeleted(alarm) ? (
          <button
            type="button"
            aria-label={`Add alarm for ${label}`}
            onClick={() => onAlarmChange(toggleAlarm(alarm))}
            className="flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-medium text-zinc-600"
          >
            <BellPlus size={16} aria-hidden />
            Add alarm
          </button>
        ) : (
          <>
            <button
              type="button"
              aria-label={`Alarm settings for ${label}: ${describeLeadTime(alarm.minutesBefore)}`}
              onClick={onOpenAlarm}
              className={`flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm ${alarm.enabled ? 'font-medium text-zinc-900' : 'text-zinc-500'}`}
            >
              <AlarmIcon size={16} aria-hidden />
              {describeLeadTime(alarm.minutesBefore)}
              <ChevronRight size={14} className="text-zinc-400" aria-hidden />
            </button>
            <Toggle
              label={`Alarm for ${label}`}
              checked={alarm.enabled}
              onChange={() => onAlarmChange(toggleAlarm(alarm))}
            />
          </>
        )}
      </div>
    </li>
  );
}

interface EmptyStateProps {
  text: string;
  onUpload: () => void;
  onSample?: () => void;
}

function EmptyState({ text, onUpload, onSample }: EmptyStateProps) {
  return (
    <div className="px-4 py-12 text-center">
      <p className="mb-5 text-zinc-600">{text}</p>
      <div className="flex flex-col items-center gap-2">
        <Button variant="secondary" onClick={onUpload}>
          Upload CSV
        </Button>
        {onSample && (
          <button
            type="button"
            onClick={onSample}
            className="min-h-11 px-4 text-sm text-zinc-600 underline underline-offset-4"
          >
            Try it with sample data
          </button>
        )}
      </div>
    </div>
  );
}
