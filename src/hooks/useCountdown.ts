// 서버 마감 시각까지 남은 초. 0.25초마다 다시 계산한다.
import { useEffect, useState } from 'react';
import { serverNow } from '../lib/serverClock';

export function useCountdown(deadlineAt: number | null): number | null {
  const [now, setNow] = useState(() => serverNow());

  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 250);
    return () => clearInterval(id);
  }, []);

  if (deadlineAt === null) return null;
  return Math.max(0, Math.ceil((deadlineAt - now) / 1000));
}

/** 222 → "03:42" */
export function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
