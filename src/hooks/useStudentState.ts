import { useCallback, useEffect, useState } from 'react';
import type { StudentState } from '../../shared/views';
import { studentApi } from '../lib/studentApi';
import { usePolling } from './usePolling';

const PLAYING_INTERVAL_MS = 1_000;
const FINISHED_INTERVAL_MS = 5_000;

export function useStudentState(sessionId: string) {
  const [finished, setFinished] = useState(false);
  const load = useCallback(() => studentApi.state(sessionId), [sessionId]);
  const polling = usePolling<StudentState>(load, finished ? FINISHED_INTERVAL_MS : PLAYING_INTERVAL_MS);

  const isResult = polling.data?.view?.screen === 'RESULT';
  useEffect(() => {
    setFinished(isResult);
  }, [isResult]);

  return polling;
}
