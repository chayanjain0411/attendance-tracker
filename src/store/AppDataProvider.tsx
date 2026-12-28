import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { STORAGE_KEY } from '../constants';
import { AppDataContext } from '../hooks/useAppData';
import { loadAppData, StorageError } from '../lib/storage';

/** Holds the one copy of the saved data that all screens share. */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(loadAppData);
  const [error, setError] = useState<string | null>(null);

  const update = useCallback((change: () => void): boolean => {
    try {
      change();
      setError(null);
      return true;
    } catch (cause) {
      setError(cause instanceof StorageError ? cause.message : 'Something went wrong. Try again.');
      return false;
    } finally {
      setData(loadAppData());
    }
  }, []);

  // Pick up changes made in another browser tab.
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setData(loadAppData());
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  const store = useMemo(() => ({ data, error, update }), [data, error, update]);
  return <AppDataContext value={store}>{children}</AppDataContext>;
}
