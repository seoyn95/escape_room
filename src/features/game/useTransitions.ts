import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoomSharedView } from '../../../shared/views';

export type TransitionKind = 'start' | 'key1' | 'key1AfterPass' | 'key2' | 'passDone' | 'roleSwap' | 'lastRoom';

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

  useEffect(() => {
    if (!current) return;
    const seconds = AUTO_SECONDS[current];
    if (!seconds) return;
    const timer = setTimeout(done, seconds * 1000);
    return () => clearTimeout(timer);
  }, [current, done]);

  return { current, done };
}
