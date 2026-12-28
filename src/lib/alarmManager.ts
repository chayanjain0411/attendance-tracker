import { DEFAULT_ALARM } from '../constants';
import type { AlarmConfig, ClassSlot, Subject } from '../types';
import { atTime, formatTime } from './dates';
import { loadAppData } from './storage';

/** Choices offered in the UI, in minutes before class. */
export const LEAD_TIMES = [0, 5, 10, 15, 30, 60] as const;

/**
 * Every slot must have an AlarmConfig, so a deleted alarm is stored as one that does nothing.
 * An alarm that is only switched off keeps its sound and vibrate settings.
 */
export const DELETED_ALARM: AlarmConfig = {
  enabled: false,
  minutesBefore: 10,
  sound: false,
  vibrate: false,
};

export function isAlarmDeleted(alarm: AlarmConfig): boolean {
  return !alarm.enabled && !alarm.sound && !alarm.vibrate;
}

/** Switches an alarm on or off. A deleted one comes back with the default settings. */
export function toggleAlarm(alarm: AlarmConfig): AlarmConfig {
  return isAlarmDeleted(alarm)
    ? { ...DEFAULT_ALARM, enabled: true }
    : { ...alarm, enabled: !alarm.enabled };
}

export function describeLeadTime(minutes: number): string {
  return minutes === 0 ? 'At class start' : `${minutes} min before`;
}

// ---------------------------------------------------------------------------
// Scheduling
// ---------------------------------------------------------------------------

const CHECK_EVERY_MS = 5_000;
/** A delayed alarm still rings until this long after class starts, then it is dropped. */
const LATE_LIMIT_MS = 5 * 60_000;

export interface ActiveAlarm {
  slot: ClassSlot;
  subject: Subject;
}

/** Slots whose alarm time falls after `from`, up to and including `to`. */
export function getDueSlots(slots: readonly ClassSlot[], from: Date, to: Date): ClassSlot[] {
  return slots.filter(({ alarm, day, startTime }) => {
    if (!alarm.enabled) return false;
    // Yesterday to two days ahead covers alarms on the other side of midnight.
    return [-1, 0, 1, 2].some((offset) => {
      const classStart = atTime(to, offset, startTime);
      if (classStart.getDay() !== day) return false;
      const due = classStart.getTime() - alarm.minutesBefore * 60_000;
      return (
        due > from.getTime() &&
        due <= to.getTime() &&
        to.getTime() <= classStart.getTime() + LATE_LIMIT_MS
      );
    });
  });
}

/**
 * Rings alarms while the app is open. Returns a function that stops it.
 * It compares clock times instead of setting one long timer per class, because browsers
 * delay timers in background tabs: a late check still finds every alarm it passed.
 */
export function startAlarmManager(onAlarm: (alarm: ActiveAlarm) => void): () => void {
  let lastCheck = new Date();

  const check = () => {
    const now = new Date();
    const { slots, subjects } = loadAppData();
    const due = getDueSlots(slots, lastCheck, now);
    lastCheck = now;
    for (const slot of due) {
      const subject = subjects.find((s) => s.id === slot.subjectId);
      if (!subject) continue;
      onAlarm({ slot, subject });
      void ring({ slot, subject });
    }
  };

  // Browsers keep sound blocked until the first tap on the page.
  const unlockSound = () => void getRunningAudio();

  const timer = setInterval(check, CHECK_EVERY_MS);
  document.addEventListener('visibilitychange', check);
  document.addEventListener('click', unlockSound);

  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', check);
    document.removeEventListener('click', unlockSound);
  };
}

export interface RingResult {
  soundPlayed: boolean;
  notificationShown: boolean;
}

async function ring({ slot, subject }: ActiveAlarm, isTest = false): Promise<RingResult> {
  const { sound, vibrate } = slot.alarm;
  if (vibrate) navigator.vibrate?.([300, 150, 300]);
  const [soundPlayed, notificationShown] = await Promise.all([
    sound ? playChime() : false,
    showNotification(
      isTest ? `Test: ${subject.name}` : subject.name,
      [`Class at ${formatTime(slot.startTime)}`, slot.room, slot.profName]
        .filter(Boolean)
        .join(' · '),
      slot,
    ),
  ]);
  return { soundPlayed, notificationShown };
}

/** Call from a tap: browsers only allow the permission prompt and sound after one. */
export async function testAlarm(alarm: ActiveAlarm): Promise<RingResult> {
  const audioReady = getRunningAudio();
  await requestNotificationPermission();
  await audioReady;
  return ring(alarm, true);
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export type NotificationStatus = NotificationPermission | 'unsupported';

export function getNotificationStatus(): NotificationStatus {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

export async function requestNotificationPermission(): Promise<NotificationStatus> {
  const status = getNotificationStatus();
  return status === 'default' ? Notification.requestPermission() : status;
}

async function showNotification(title: string, body: string, slot: ClassSlot): Promise<boolean> {
  if (getNotificationStatus() !== 'granted') return false;
  // The shared tag stops two open tabs from showing the same alarm twice.
  const options = { body, tag: slot.id, silent: !slot.alarm.sound };
  try {
    const worker = await navigator.serviceWorker?.getRegistration();
    if (worker?.active) await worker.showNotification(title, options);
    else new Notification(title, options);
    return true;
  } catch (error) {
    console.error('Could not show the notification.', error);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Chime (Web Audio, so there is no sound file to load)
// ---------------------------------------------------------------------------

let audio: AudioContext | undefined;

/** Returns undefined if the browser is still blocking sound. */
async function getRunningAudio(): Promise<AudioContext | undefined> {
  audio ??= new AudioContext();
  if (audio.state !== 'running') {
    // resume() can stay pending forever without a tap, so don't wait on it alone.
    await Promise.race([
      audio.resume().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, 500)),
    ]);
  }
  return audio.state === 'running' ? audio : undefined;
}

export async function playChime(): Promise<boolean> {
  const context = await getRunningAudio();
  if (!context) return false;

  const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
  for (const repeat of [0, 1]) {
    notes.forEach((frequency, index) => {
      const start = context.currentTime + repeat * 1.2 + index * 0.2;
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.8);
      oscillator.connect(volume).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.8);
    });
  }
  return true;
}
