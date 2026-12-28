import { createContext, useContext } from 'react';
import type { AppData } from '../types';

export interface AppDataStore {
  data: AppData;
  /** Message for the user when the last save failed */
  error: string | null;
  /** Runs calls from lib/storage, then refreshes every screen. Returns false if saving failed. */
  update: (change: () => void) => boolean;
}

export const AppDataContext = createContext<AppDataStore | null>(null);

export function useAppData(): AppDataStore {
  const store = useContext(AppDataContext);
  if (!store) throw new Error('useAppData must be used inside AppDataProvider');
  return store;
}
