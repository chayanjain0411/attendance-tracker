import { DEFAULT_ALARM, DEFAULT_TARGET_PERCENTAGE, DEFAULT_TOTAL_CLASSES } from '../constants';
import type { AppData, ClassSlot, DayOfWeek, Subject, TimeHHmm } from '../types';
import { DAY_NAMES } from './dates';
import { downloadFile } from './download';
import { createId, loadAppData, saveAppData } from './storage';
import { nextSubjectColor } from './subjects';

const COLUMNS = [
  'Subject',
  'Professor',
  'Day',
  'Start Time',
  'End Time',
  'Room',
  'Total Classes',
  'Alarm Minutes',
] as const;
type Column = (typeof COLUMNS)[number];
const REQUIRED: readonly Column[] = ['Subject', 'Day', 'Start Time', 'End Time'];

const TEMPLATE_ROWS = [
  'Heat Transfer,Prof. Sample B,Monday,11:00,11:50,Room 102,39,10',
  'Heat Transfer,Prof. Sample B,Thursday,10:00,10:50,Room 102,39,10',
  'Fluid Mechanics,Prof. Sample D,Tuesday,14:00,14:50,Lab 2,39,',
];

export function downloadCsvTemplate(): void {
  const lines = [COLUMNS.join(','), ...TEMPLATE_ROWS];
  downloadFile('timetable-template.csv', `${lines.join('\r\n')}\r\n`, 'text/csv;charset=utf-8');
}

/** What an import would add. Nothing is saved until applyTimetable(). */
export interface TimetableImport {
  subjects: Subject[];
  slots: ClassSlot[];
  /** Classes left out because the same subject already has one at that day and time */
  duplicates: number;
  /** If there are any, nothing should be imported */
  errors: string[];
}

export function parseTimetableCsv(csv: string, current: AppData): TimetableImport {
  const result: TimetableImport = { subjects: [], slots: [], duplicates: 0, errors: [] };
  const [header, ...rows] = splitCsv(csv);
  if (!header) return { ...result, errors: ['The file is empty.'] };

  const simplify = (value: string) => value.toLowerCase().replace(/[^a-z]/g, '');
  const headings = header.cells.map(simplify);
  const missing = REQUIRED.filter((column) => !headings.includes(simplify(column)));
  if (missing.length > 0) {
    return { ...result, errors: [`Missing column: ${missing.join(', ')}. Try the template.`] };
  }
  if (rows.length === 0) return { ...result, errors: ['The file has no classes in it.'] };

  const now = new Date().toISOString();
  const byName = new Map(current.subjects.map((s) => [nameKey(s.name), s]));
  const slotKey = (s: ClassSlot) => `${s.subjectId} ${s.day} ${s.startTime}`;
  const taken = new Set(current.slots.map(slotKey));

  for (const { cells, line } of rows) {
    const cell = (column: Column) => cells[headings.indexOf(simplify(column))]?.trim() ?? '';
    const problems: string[] = [];

    const name = cell('Subject');
    if (!name) problems.push('subject is empty');
    const day = parseDay(cell('Day'));
    if (day === undefined) problems.push(`"${cell('Day')}" is not a day`);
    const startTime = parseTime(cell('Start Time'));
    if (!startTime) problems.push(`"${cell('Start Time')}" is not a time`);
    const endTime = parseTime(cell('End Time'));
    if (!endTime) problems.push(`"${cell('End Time')}" is not a time`);
    if (startTime && endTime && endTime <= startTime) {
      problems.push('end time must be after start time');
    }
    const total = parseWhole(cell('Total Classes'), 1, 1000);
    if (total === undefined) problems.push('total classes must be 1 to 1000');
    const lead = parseWhole(cell('Alarm Minutes'), 0, 1440);
    if (lead === undefined) problems.push('alarm minutes must be 0 to 1440');

    if (
      problems.length > 0 ||
      day === undefined ||
      !startTime ||
      !endTime ||
      total === undefined ||
      lead === undefined
    ) {
      result.errors.push(`Line ${line}: ${problems.join('; ')}.`);
      continue;
    }

    let subject = byName.get(nameKey(name));
    if (!subject) {
      subject = {
        id: createId(),
        name,
        color: nextSubjectColor([...byName.values()]),
        totalExpectedClasses: total ?? DEFAULT_TOTAL_CLASSES,
        targetPercentage: DEFAULT_TARGET_PERCENTAGE,
        createdAt: now,
        updatedAt: now,
      };
      byName.set(nameKey(name), subject);
      result.subjects.push(subject);
    }

    const room = cell('Room');
    const slot: ClassSlot = {
      id: createId(),
      subjectId: subject.id,
      profName: cell('Professor'),
      day,
      startTime,
      endTime,
      ...(room && { room }),
      alarm:
        lead === null
          ? { ...DEFAULT_ALARM }
          : { ...DEFAULT_ALARM, enabled: true, minutesBefore: lead },
    };
    if (taken.has(slotKey(slot))) {
      result.duplicates++;
    } else {
      taken.add(slotKey(slot));
      result.slots.push(slot);
    }
  }
  return result;
}

/** Adds to the existing timetable. Never changes or removes what is already there. */
export function applyTimetable({ subjects, slots }: TimetableImport): void {
  const data = loadAppData();
  saveAppData({
    ...data,
    subjects: [...data.subjects, ...subjects],
    slots: [...data.slots, ...slots],
  });
}

/** Excel often saves CSV files in an older encoding instead of UTF-8. */
export async function readCsvFile(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** Subject names are matched ignoring case and extra spaces. */
export function nameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Accepts "Monday", "mon" and other shortened forms of at least 3 letters. */
function parseDay(value: string): DayOfWeek | undefined {
  const text = value.toLowerCase().replace(/\.$/, '');
  if (text.length < 3) return undefined;
  const index = DAY_NAMES.findIndex((day) => day.toLowerCase().startsWith(text));
  return index === -1 ? undefined : (index as DayOfWeek);
}

/** Accepts "14:00", "9:00", "9:00 AM" and "09:00:00". */
function parseTime(value: string): TimeHHmm | undefined {
  const match = /^(\d{1,2})[:.](\d{2})(?::\d{2})?\s*(?:([ap])\.?m\.?)?$/i.exec(value);
  if (!match) return undefined;
  let hours = Number(match[1]);
  const half = match[3]?.toLowerCase();
  if (half) {
    if (hours < 1 || hours > 12) return undefined;
    hours = (hours % 12) + (half === 'p' ? 12 : 0);
  }
  if (hours > 23 || Number(match[2]) > 59) return undefined;
  return `${String(hours).padStart(2, '0')}:${match[2]}`;
}

/** null = blank, undefined = not valid */
function parseWhole(value: string, min: number, max: number): number | null | undefined {
  if (value === '') return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : undefined;
}

/** Splits CSV text into rows, skipping blank ones. Handles quotes and , ; or tab separators. */
function splitCsv(csv: string): { cells: string[]; line: number }[] {
  const text = csv.replace(/^\uFEFF/, '');
  const firstLine = text.split(/[\r\n]/, 1)[0];
  const count = (separator: string) => firstLine.split(separator).length;
  const separator = [',', ';', '\t'].reduce((a, b) => (count(b) > count(a) ? b : a));

  const rows: { cells: string[]; line: number }[] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let rowLine = 1;

  const endRow = () => {
    cells.push(cell);
    if (cells.some((value) => value.trim() !== '')) rows.push({ cells, line: rowLine });
    cells = [];
    cell = '';
  };

  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    const isLineEnd = character === '\n' || (character === '\r' && text[i + 1] !== '\n');
    if (isLineEnd) line++;

    if (quoted) {
      if (character !== '"') cell += character;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (character === '"' && cell === '') {
      quoted = true;
    } else if (character === separator) {
      cells.push(cell);
      cell = '';
    } else if (isLineEnd) {
      endRow();
      rowLine = line;
    } else if (character !== '\r') {
      cell += character;
    }
  }
  endRow();
  return rows;
}
