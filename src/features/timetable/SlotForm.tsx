import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { DeleteButton } from '../../components/ui/DeleteButton';
import { Field, inputClass } from '../../components/ui/Field';
import { Sheet } from '../../components/ui/Sheet';
import { DEFAULT_ALARM } from '../../constants';
import { DAY_NAMES, WEEK_ORDER } from '../../lib/dates';
import { createId } from '../../lib/storage';
import type { ClassSlot, DayOfWeek, ID, Subject } from '../../types';

interface SlotFormProps {
  /** Leave out to add a new class */
  slot?: ClassSlot;
  /** Must not be empty */
  subjects: Subject[];
  /** Preselected when adding */
  subjectId?: ID;
  getProfName: (subjectId: ID) => string;
  onSave: (slot: ClassSlot) => void;
  onDelete: (slot: ClassSlot) => void;
  onClose: () => void;
}

export function SlotForm({
  slot,
  subjects,
  subjectId: initialSubjectId = subjects[0].id,
  getProfName,
  onSave,
  onDelete,
  onClose,
}: SlotFormProps) {
  const [subjectId, setSubjectId] = useState(slot?.subjectId ?? initialSubjectId);
  const [profName, setProfName] = useState(slot?.profName ?? getProfName(initialSubjectId));
  const [day, setDay] = useState<DayOfWeek>(slot?.day ?? 1);
  const [startTime, setStartTime] = useState(slot?.startTime ?? '09:00');
  const [endTime, setEndTime] = useState(slot?.endTime ?? '09:50');
  const [room, setRoom] = useState(slot?.room ?? '');

  const endsTooEarly = startTime !== '' && endTime !== '' && endTime <= startTime;

  const changeSubject = (id: ID) => {
    // Follow the subject's professor, unless a different name was typed in.
    if (profName === getProfName(subjectId)) setProfName(getProfName(id));
    setSubjectId(id);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (endsTooEarly) return;
    onSave({
      id: slot?.id ?? createId(),
      subjectId,
      profName: profName.trim(),
      day,
      startTime,
      endTime,
      ...(room.trim() && { room: room.trim() }),
      alarm: slot?.alarm ?? { ...DEFAULT_ALARM },
    });
  };

  return (
    <Sheet title={slot ? 'Edit class' : 'Add class'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Subject">
          <select
            className={inputClass}
            value={subjectId}
            onChange={(e) => changeSubject(e.target.value)}
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Day">
          <select
            className={inputClass}
            value={day}
            onChange={(e) => setDay(Number(e.target.value) as DayOfWeek)}
          >
            {WEEK_ORDER.map((d) => (
              <option key={d} value={d}>
                {DAY_NAMES[d]}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts">
            <input
              className={inputClass}
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </Field>
          <Field label="Ends">
            <input
              className={inputClass}
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </Field>
        </div>
        {endsTooEarly && (
          <p role="alert" className="text-sm text-red-700">
            The end time must be after the start time.
          </p>
        )}
        <Field label="Room (optional)">
          <input className={inputClass} value={room} onChange={(e) => setRoom(e.target.value)} />
        </Field>
        <Field label="Professor name">
          <input
            className={inputClass}
            value={profName}
            onChange={(e) => setProfName(e.target.value)}
          />
        </Field>
        <Button type="submit" className="w-full" disabled={endsTooEarly}>
          {slot ? 'Save changes' : 'Add class'}
        </Button>
      </form>
      {slot && (
        <div className="mt-2">
          <DeleteButton
            label="Delete class"
            warning="This removes the class and its alarm from your week. Attendance you already marked is kept."
            onDelete={() => onDelete(slot)}
          />
        </div>
      )}
    </Sheet>
  );
}
