export type ID = string;          // crypto.randomUUID()
export type ISODate = string;     // "2026-12-28", local date
export type ISODateTime = string; // full timestamp
export type TimeHHmm = string;    // "09:30", 24-hour local time

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday, same as Date.getDay()

export type AttendanceStatus =
  | 'present'
  | 'absent'
  | 'prof_absent'
  | 'cancelled'
  | 'holiday';

export interface AlarmConfig {
  enabled: boolean;
  minutesBefore: number; // 0 = at class start
  sound: boolean;
  vibrate: boolean;
}

export interface Subject {
  id: ID;
  name: string;
  code?: string;
  color: string;                // hex, e.g. "#6366f1"
  totalExpectedClasses: number; // default 39
  targetPercentage: number;     // default 75
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface ClassSlot {
  id: ID;
  subjectId: ID;
  profName: string;
  day: DayOfWeek;
  startTime: TimeHHmm;
  endTime: TimeHHmm;
  room?: string;
  alarm: AlarmConfig;
}

export interface AttendanceLog {
  id: ID;
  subjectId: ID;
  slotId: ID | null;   // null = extra class, or its slot was deleted
  date: ISODate;
  startTime: TimeHHmm; // copied from the slot, so timetable edits don't alter history
  endTime: TimeHHmm;
  profName?: string;
  status: AttendanceStatus;
  note?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

// Everything saved in LocalStorage
export interface AppData {
  schemaVersion: 1;
  subjects: Subject[];
  slots: ClassSlot[];
  logs: AttendanceLog[];
}

// The exported JSON file
export interface BackupFile {
  app: 'attendance-tracker';
  exportedAt: ISODateTime;
  data: AppData;
}
