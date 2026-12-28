import type { AlarmConfig } from '../types';

export const DEFAULT_TOTAL_CLASSES = 39;
export const DEFAULT_TARGET_PERCENTAGE = 75;
export const STORAGE_KEY = 'attendance-tracker:v1';
export const DEFAULT_ALARM: AlarmConfig = {
  enabled: false,
  minutesBefore: 10,
  sound: true,
  vibrate: true,
};
