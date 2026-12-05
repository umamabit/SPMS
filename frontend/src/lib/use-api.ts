'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage } from './api';

/** Minimal data hook: fetches `path` (re-fetches when the key changes), exposes reload(). Pass null to skip. */
export function useApi<T>(path: string | null, query?: Record<string, string | number | boolean | undefined | null>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);
  const key = path ? path + JSON.stringify(query ?? {}) : null;
  const latest = useRef(key);

  const load = useCallback(async () => {
    if (!path) return;
    latest.current = key;
    setLoading(true);
    try {
      const r = await api<T>(path, { query });
      if (latest.current === key) {
        setData(r);
        setError(null);
      }
    } catch (e) {
      if (latest.current === key) setError(errorMessage(e));
    } finally {
      if (latest.current === key) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, loading, reload: load, setData };
}
