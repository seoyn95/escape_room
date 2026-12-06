// 정해진 간격으로 서버에서 최신 정보를 가져온다.
// - 이전 요청이 끝난 뒤에 다음 요청을 보낸다 (요청이 쌓이지 않음)
// - 화면이 꺼져 있거나 다른 탭이면 멈췄다가, 돌아오면 바로 가져온다 (서버 호출 절약)
// - 늦게 도착한 오래된 응답은 버린다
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
    if (mine < applied.current) return; // 더 최근에 보낸 요청의 응답이 이미 반영됨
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
