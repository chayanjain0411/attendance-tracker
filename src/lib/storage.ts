import {
  DEFAULT_ALARM,
  DEFAULT_TARGET_PERCENTAGE,
  DEFAULT_TOTAL_CLASSES,
  STORAGE_KEY,
} from '../constants';
import type {
  AlarmConfig,
  AppData,
  AttendanceLog,
  AttendanceStatus,
  BackupFile,
  ClassSlot,
  DayOfWeek,
  ID,
  Subject,
} from '../types';
import { toISODate } from './dates';
import { downloadFile } from './download';

/** Unreadable data is copied here before anything can overwrite it. */
const CORRUPT_COPY_KEY = `${STORAGE_KEY}:corrupt`;

/** Its message is written to be shown to the user. */
export class StorageError extends Error {
  override name = 'StorageError';
}

// ---------------------------------------------------------------------------
// Whole-app read / write
// ---------------------------------------------------------------------------

export function createEmptyData(): AppData {
  return { schemaVersion: 1, subjects: [], slots: [], logs: [] };
}

/** Never throws on bad data: it keeps a copy of it and starts empty. */
export function loadAppData(): AppData {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return createEmptyData();
  try {
    return parseAppData(JSON.parse(raw));
  } catch (error) {
    console.error('Saved attendance data could not be read.', error);
    try {
      localStorage.setItem(CORRUPT_COPY_KEY, raw);
    } catch {
      throw new StorageError('Saved data is damaged and could not be copied to safety.');
    }
    return createEmptyData();
  }
}

/** Throws StorageError if the browser refuses the write, e.g. when storage is full. */
export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    throw new StorageError('Could not save. Browser storage is full or blocked.');
  }
}

export function clearAppData(): void {
  localStorage.removeItem(STORAGE_KEY);
}

// ---------------------------------------------------------------------------
// Subjects
// ---------------------------------------------------------------------------

export function getSubjects(): Subject[] {
  return loadAppData().subjects;
}

/** Adds the subject, or replaces the one with the same id. */
export function saveSubject(subject: Subject): void {
  const data = loadAppData();
  saveAppData({ ...data, subjects: upsert(data.subjects, subject) });
}

/** Also deletes the subject's timetable slots and attendance logs. */
export function deleteSubject(id: ID): void {
  const data = loadAppData();
  saveAppData({
    ...data,
    subjects: data.subjects.filter((s) => s.id !== id),
    slots: data.slots.filter((s) => s.subjectId !== id),
    logs: data.logs.filter((l) => l.subjectId !== id),
  });
}

// ---------------------------------------------------------------------------
// Timetable slots
// ---------------------------------------------------------------------------

export function getSlots(): ClassSlot[] {
  return loadAppData().slots;
}

export function saveSlot(slot: ClassSlot): void {
  const data = loadAppData();
  saveAppData({ ...data, slots: upsert(data.slots, slot) });
}

/** Keeps the attendance history: its logs stay, with slotId set to null. */
export function deleteSlot(id: ID): void {
  const data = loadAppData();
  saveAppData({
    ...data,
    slots: data.slots.filter((s) => s.id !== id),
    logs: data.logs.map((l) => (l.slotId === id ? { ...l, slotId: null } : l)),
  });
}

// ---------------------------------------------------------------------------
// Attendance logs
// ---------------------------------------------------------------------------

export function getLogs(subjectId?: ID): AttendanceLog[] {
  const { logs } = loadAppData();
  return subjectId === undefined ? logs : logs.filter((l) => l.subjectId === subjectId);
}

/**
 * Adds the log, or replaces the one with the same id. A log for the same slot on
 * the same date is replaced too, so one class can never be counted twice.
 */
export function saveLog(log: AttendanceLog): void {
  const data = loadAppData();
  const others = data.logs.filter((l) => l.id === log.id || !isSameClass(l, log));
  saveAppData({ ...data, logs: upsert(others, log) });
}

export function deleteLog(id: ID): void {
  const data = loadAppData();
  saveAppData({ ...data, logs: data.logs.filter((l) => l.id !== id) });
}

// ---------------------------------------------------------------------------
// Alarms (each one is stored on its timetable slot)
// ---------------------------------------------------------------------------

export function getAlarm(slotId: ID): AlarmConfig | undefined {
  return getSlots().find((s) => s.id === slotId)?.alarm;
}

/** Slots whose alarm is switched on. */
export function getSlotsWithAlarm(): ClassSlot[] {
  return getSlots().filter((s) => s.alarm.enabled);
}

export function saveAlarm(slotId: ID, changes: Partial<AlarmConfig>): void {
  const data = loadAppData();
  saveAppData({
    ...data,
    slots: data.slots.map((s) =>
      s.id === slotId ? { ...s, alarm: { ...s.alarm, ...changes } } : s,
    ),
  });
}

// ---------------------------------------------------------------------------
// Sample data
// ---------------------------------------------------------------------------

/**
 * Saves 3 Chemical Engineering subjects with 3 classes a week each (39 over 13 weeks).
 * Does nothing and returns false if there is already data, unless overwrite is true.
 */
export function seedSampleData(overwrite = false): boolean {
  const current = loadAppData();
  const hasData = current.subjects.length + current.slots.length + current.logs.length > 0;
  if (hasData && !overwrite) return false;

  const now = new Date().toISOString();
  const subject = (name: string, code: string, color: string): Subject => ({
    id: createId(),
    name,
    code,
    color,
    totalExpectedClasses: DEFAULT_TOTAL_CLASSES,
    targetPercentage: DEFAULT_TARGET_PERCENTAGE,
    createdAt: now,
    updatedAt: now,
  });

  const reaction = subject('Chemical Reaction Engineering', 'CH301', '#6366f1');
  const heat = subject('Heat Transfer', 'CH302', '#f97316');
  const mass = subject('Mass Transfer Operations', 'CH303', '#10b981');

  const slot = (
    { id: subjectId }: Subject,
    profName: string,
    room: string,
    day: DayOfWeek,
    startTime: string,
    endTime: string,
  ): ClassSlot => ({
    id: createId(),
    subjectId,
    profName,
    room,
    day,
    startTime,
    endTime,
    alarm: { ...DEFAULT_ALARM, enabled: true },
  });

  saveAppData({
    schemaVersion: 1,
    subjects: [reaction, heat, mass],
    slots: [
      slot(reaction, 'Prof. Sample A', 'Room 101', 1, '09:00', '09:50'),
      slot(heat, 'Prof. Sample B', 'Room 102', 1, '11:00', '11:50'),
      slot(mass, 'Prof. Sample C', 'Room 103', 2, '10:00', '10:50'),
      slot(heat, 'Prof. Sample B', 'Room 102', 2, '14:00', '14:50'),
      slot(reaction, 'Prof. Sample A', 'Room 101', 3, '09:00', '09:50'),
      slot(mass, 'Prof. Sample C', 'Room 103', 3, '11:00', '11:50'),
      slot(heat, 'Prof. Sample B', 'Room 102', 4, '10:00', '10:50'),
      slot(reaction, 'Prof. Sample A', 'Room 101', 5, '09:00', '09:50'),
      slot(mass, 'Prof. Sample C', 'Room 103', 5, '11:00', '11:50'),
    ],
    logs: [],
  });
  return true;
}

// ---------------------------------------------------------------------------
// Backup: export and import
// ---------------------------------------------------------------------------

export function createBackup(): BackupFile {
  return {
    app: 'attendance-tracker',
    exportedAt: new Date().toISOString(),
    data: loadAppData(),
  };
}

/** Downloads everything as attendance-backup-YYYY-MM-DD.json. */
export function downloadBackup(): void {
  downloadFile(
    `attendance-backup-${toISODate(new Date())}.json`,
    JSON.stringify(createBackup(), null, 2),
    'application/json',
  );
}

/** Checks a backup without saving it. Throws StorageError naming the first problem. */
export function parseBackup(json: string): BackupFile {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    throw new StorageError('This file is not valid JSON.');
  }
  if (!isRecord(value) || value.app !== 'attendance-tracker') {
    throw new StorageError('This file is not an Attendance Tracker backup.');
  }
  return {
    app: 'attendance-tracker',
    exportedAt: timestamp(value, 'exportedAt', 'backup'),
    data: parseAppData(value.data),
  };
}

/** Replaces all current data. If the file has any problem, nothing is changed. */
export async function importBackup(file: File): Promise<AppData> {
  const { data } = parseBackup(await file.text());
  saveAppData(data);
  return data;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** crypto.randomUUID() is missing on plain http, e.g. when testing on a phone over Wi-Fi. */
export function createId(): ID {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function upsert<T extends { id: ID }>(items: T[], item: T): T[] {
  return items.some((i) => i.id === item.id)
    ? items.map((i) => (i.id === item.id ? item : i))
    : [...items, item];
}

function isSameClass(a: AttendanceLog, b: AttendanceLog): boolean {
  return a.slotId !== null && a.slotId === b.slotId && a.date === b.date;
}

// ---------------------------------------------------------------------------
// Validation: rebuilds every record from known fields and rejects wrong types
// ---------------------------------------------------------------------------

type Raw = Record<string, unknown>;

const STATUSES: readonly AttendanceStatus[] = [
  'present',
  'absent',
  'prof_absent',
  'cancelled',
  'holiday',
];

function parseAppData(value: unknown): AppData {
  if (!isRecord(value)) throw new StorageError('The data section is missing.');
  if (value.schemaVersion !== 1) {
    throw new StorageError('This data was made by a different version of the app.');
  }

  const subjects = list(value, 'subjects', parseSubject);
  const subjectIds = new Set(subjects.map((s) => s.id));

  const slots = list(value, 'slots', parseSlot);
  const slotIds = new Set(slots.map((s) => s.id));

  const logs = list(value, 'logs', parseLog).map((log) =>
    log.slotId !== null && !slotIds.has(log.slotId) ? { ...log, slotId: null } : log,
  );

  if ([...slots, ...logs].some((item) => !subjectIds.has(item.subjectId))) {
    throw new StorageError('Some classes belong to a subject that is not in the data.');
  }

  const marked = new Set<string>();
  for (const { slotId, date } of logs) {
    if (slotId === null) continue;
    const key = `${date} ${slotId}`;
    if (marked.has(key)) throw new StorageError(`A class on ${date} is marked twice.`);
    marked.add(key);
  }

  return { schemaVersion: 1, subjects, slots, logs };
}

function parseSubject(raw: Raw, at: string): Subject {
  return {
    id: text(raw, 'id', at),
    name: text(raw, 'name', at),
    ...optionalText(raw, 'code', at),
    color: text(raw, 'color', at, /^#[0-9a-f]{6}$/i),
    totalExpectedClasses: integer(raw, 'totalExpectedClasses', at, 1, 1000),
    targetPercentage: number(raw, 'targetPercentage', at, 0, 100),
    createdAt: timestamp(raw, 'createdAt', at),
    updatedAt: timestamp(raw, 'updatedAt', at),
  };
}

function parseSlot(raw: Raw, at: string): ClassSlot {
  return {
    id: text(raw, 'id', at),
    subjectId: text(raw, 'subjectId', at),
    profName: text(raw, 'profName', at, /^/),
    day: integer(raw, 'day', at, 0, 6) as DayOfWeek,
    ...times(raw, at),
    ...optionalText(raw, 'room', at),
    alarm: parseAlarm(raw.alarm, `${at}.alarm`),
  };
}

function parseAlarm(raw: unknown, at: string): AlarmConfig {
  if (!isRecord(raw)) throw invalid(at);
  return {
    enabled: bool(raw, 'enabled', at),
    minutesBefore: integer(raw, 'minutesBefore', at, 0, 1440),
    sound: bool(raw, 'sound', at),
    vibrate: bool(raw, 'vibrate', at),
  };
}

function parseLog(raw: Raw, at: string): AttendanceLog {
  const status = STATUSES.find((s) => s === raw.status);
  if (status === undefined) throw invalid(`${at}.status`);
  return {
    id: text(raw, 'id', at),
    subjectId: text(raw, 'subjectId', at),
    slotId: raw.slotId === null ? null : text(raw, 'slotId', at),
    date: calendarDate(raw, 'date', at),
    ...times(raw, at),
    ...optionalText(raw, 'profName', at),
    status,
    ...optionalText(raw, 'note', at),
    createdAt: timestamp(raw, 'createdAt', at),
    updatedAt: timestamp(raw, 'updatedAt', at),
  };
}

function invalid(field: string): StorageError {
  return new StorageError(`Invalid or missing value: ${field}`);
}

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function list<T extends { id: ID }>(
  raw: Raw,
  key: string,
  parse: (item: Raw, at: string) => T,
): T[] {
  const value = raw[key];
  if (!Array.isArray(value)) throw invalid(key);
  const seen = new Set<ID>();
  return value.map((item: unknown, index) => {
    const at = `${key}[${index}]`;
    if (!isRecord(item)) throw invalid(at);
    const parsed = parse(item, at);
    if (seen.has(parsed.id)) throw new StorageError(`Duplicate id: ${at}`);
    seen.add(parsed.id);
    return parsed;
  });
}

/** By default, any text that is not blank. */
function text(raw: Raw, key: string, at: string, pattern = /\S/): string {
  const value = raw[key];
  if (typeof value !== 'string' || !pattern.test(value)) throw invalid(`${at}.${key}`);
  return value;
}

function optionalText<K extends string>(raw: Raw, key: K, at: string): { [P in K]?: string } {
  if (raw[key] === undefined) return {};
  return { [key]: text(raw, key, at, /^/) } as { [P in K]?: string };
}

function number(raw: Raw, key: string, at: string, min: number, max: number): number {
  const value = raw[key];
  if (typeof value !== 'number' || !(value >= min && value <= max)) throw invalid(`${at}.${key}`);
  return value;
}

function integer(raw: Raw, key: string, at: string, min: number, max: number): number {
  const value = number(raw, key, at, min, max);
  if (!Number.isInteger(value)) throw invalid(`${at}.${key}`);
  return value;
}

function bool(raw: Raw, key: string, at: string): boolean {
  const value = raw[key];
  if (typeof value !== 'boolean') throw invalid(`${at}.${key}`);
  return value;
}

function times(raw: Raw, at: string): { startTime: string; endTime: string } {
  const pattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  const startTime = text(raw, 'startTime', at, pattern);
  const endTime = text(raw, 'endTime', at, pattern);
  if (endTime <= startTime) throw invalid(`${at}.endTime`);
  return { startTime, endTime };
}

function timestamp(raw: Raw, key: string, at: string): string {
  const value = text(raw, key, at, /^\d{4}-\d{2}-\d{2}T/);
  if (Number.isNaN(Date.parse(value))) throw invalid(`${at}.${key}`);
  return value;
}

/** Rejects dates that do not exist, such as 2026-02-30. */
function calendarDate(raw: Raw, key: string, at: string): string {
  const value = text(raw, key, at, /^\d{4}-\d{2}-\d{2}$/);
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw invalid(`${at}.${key}`);
  }
  return value;
}
