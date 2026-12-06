import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiError, ApiResponse } from '../../shared/api';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting';

export function usePolling<T>(load: () => Promise<ApiResponse<T>>, intervalMs: number, enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError['error'] | null>(null);
  const [failures, setFailures] = useState(0);

  const loadRef = useRef(load);
  const intervalRef = useRef(intervalMs);
  useEffect(() => {
    loadRef.current = load;
    intervalRef.current = intervalMs;
  });

  const issued = useRef(0);
  const applied = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++issued.current;
    const result = await loadRef.current();
    if (mine < applied.current) return;
    applied.current = mine;
    if (result.ok) {
      setData(result.data);
      setError(null);
      setFailures(0);
    } else {
      setError(result.error);
      setFailures((count) => count + 1);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      if (stopped) return;
      if (document.visibilityState === 'visible') await refresh();
      if (!stopped) timer = setTimeout(tick, intervalRef.current);
    };
    void tick();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, refresh]);

  let connection: ConnectionStatus = 'connected';
  if (data === null && error === null) connection = 'connecting';
  else if (failures >= 2 && error?.code === 'TEMPORARY_UNAVAILABLE') connection = 'reconnecting';

  return { data, error, refresh, connection };
}
