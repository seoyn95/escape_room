// 전환 화면 순서 정하기 (명세 S-12, 10.0절).
// 서버 상태가 바뀐 순간을 이전 상태와 비교해서, 보여 줄 전환 화면을 차례로 쌓는다.
// 새로고침 직후(처음 받은 상태)에는 아무것도 쌓지 않는다.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoomSharedView } from '../../../shared/views';

export type TransitionKind = 'start' | 'key1' | 'key1AfterPass' | 'key2' | 'passDone' | 'roleSwap' | 'lastRoom';

/** 자동으로 넘어가는 전환 화면과 보여 주는 시간(초). 나머지는 "확인"을 눌러야 넘어간다 */
export const AUTO_SECONDS: Partial<Record<TransitionKind, number>> = {
  start: 1.5,
  key1: 1.5,
  key1AfterPass: 1.5,
  key2: 1.8,
  passDone: 1.5,
};

export function useTransitions(room: RoomSharedView | null) {
  const [queue, setQueue] = useState<TransitionKind[]>([]);
  const previous = useRef<RoomSharedView | null>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = room;
    if (!before || !room) return;

    const next: TransitionKind[] = [];
    if (before.status === 'LOBBY' && room.status === 'ACTIVE') next.push('start');
    if (room.keys >= 2 && before.keys < 2) next.push('key2');
    else if (room.keys === 1 && before.keys === 0) {
      if (room.mission === 'M3') next.push('key1AfterPass', 'lastRoom');
      else next.push('key1', 'roleSwap');
    } else if (room.passUsed && !before.passUsed) {
      next.push('passDone');
      if (room.mission === 'M2') next.push('roleSwap');
      if (room.mission === 'M3') next.push('lastRoom');
    }
    if (next.length > 0) setQueue((q) => [...q, ...next]);
  }, [room]);

  const current = queue[0] ?? null;
  const done = useCallback(() => setQueue((q) => q.slice(1)), []);

  // 자동 전환 화면은 정해진 시간이 지나면 넘긴다
  useEffect(() => {
    if (!current) return;
    const seconds = AUTO_SECONDS[current];
    if (!seconds) return;
    const timer = setTimeout(done, seconds * 1000);
    return () => clearTimeout(timer);
  }, [current, done]);

  return { current, done };
}
