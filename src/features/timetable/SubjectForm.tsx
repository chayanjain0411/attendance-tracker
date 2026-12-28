import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { DeleteButton } from '../../components/ui/DeleteButton';
import { Field, inputClass } from '../../components/ui/Field';
import { Sheet } from '../../components/ui/Sheet';
import { DEFAULT_TARGET_PERCENTAGE, DEFAULT_TOTAL_CLASSES } from '../../constants';
import { createId } from '../../lib/storage';
import { nextSubjectColor } from '../../lib/subjects';
import { nameKey } from '../../lib/timetableCsv';
import type { AppData, Subject } from '../../types';

interface SubjectFormProps {
  /** Leave out to add a new subject */
  subject?: Subject;
  data: AppData;
  /** Professor typed earlier for a subject that has no classes yet */
  pendingProfName?: string;
  onSave: (subject: Subject, profName: string | undefined) => void;
  onDelete: (subject: Subject) => void;
  onClose: () => void;
}

export function SubjectForm({
  subject,
  data,
  pendingProfName = '',
  onSave,
  onDelete,
  onClose,
}: SubjectFormProps) {
  const slots = data.slots.filter((s) => s.subjectId === subject?.id);
  const logCount = data.logs.filter((l) => l.subjectId === subject?.id).length;
  // The professor is stored on each class, so one subject can have several.
  const profNames = [...new Set(slots.map((s) => s.profName))];
  const hasSeveralProfs = profNames.length > 1;
  const initialProf = hasSeveralProfs ? '' : (profNames[0] ?? pendingProfName);

  const [name, setName] = useState(subject?.name ?? '');
  const [profName, setProfName] = useState(initialProf);
  const [total, setTotal] = useState(
    String(subject?.totalExpectedClasses ?? DEFAULT_TOTAL_CLASSES),
  );

  const isDuplicate = data.subjects.some(
    (s) => s.id !== subject?.id && nameKey(s.name) === nameKey(name),
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || isDuplicate) return;
    const now = new Date().toISOString();
    onSave(
      {
        ...(subject ?? {
          id: createId(),
          color: nextSubjectColor(data.subjects),
          targetPercentage: DEFAULT_TARGET_PERCENTAGE,
          createdAt: now,
        }),
        name: name.trim(),
        totalExpectedClasses: Number(total),
        updatedAt: now,
      },
      profName.trim() === initialProf ? undefined : profName.trim(),
    );
  };

  let profHint = 'Saved with the first class you add.';
  if (hasSeveralProfs) profHint = `Now: ${profNames.filter(Boolean).join(', ')}. Typing a name replaces them all.`;
  else if (slots.length > 0) profHint = "Updates all of this subject's classes.";

  return (
    <Sheet title={subject ? 'Edit subject' : 'Add subject'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Subject name">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            pattern=".*\S.*"
            title="Enter a name"
            required
          />
        </Field>
        {isDuplicate && (
          <p role="alert" className="text-sm text-red-700">
            You already have a subject with this name.
          </p>
        )}
        <Field label="Professor name" hint={profHint}>
          <input
            className={inputClass}
            value={profName}
            onChange={(e) => setProfName(e.target.value)}
          />
        </Field>
        <Field label="Total expected classes">
          <input
            className={inputClass}
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            step={1}
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            required
          />
        </Field>
        <Button type="submit" className="w-full" disabled={isDuplicate}>
          {subject ? 'Save changes' : 'Save and add a class'}
        </Button>
      </form>
      {subject && (
        <div className="mt-2">
          <DeleteButton
            label="Delete subject"
            warning={`This also deletes its ${plural(slots.length, 'weekly class', 'weekly classes')} and ${plural(logCount, 'attendance record')}.`}
            onDelete={() => onDelete(subject)}
          />
        </div>
      )}
    </Sheet>
  );
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
