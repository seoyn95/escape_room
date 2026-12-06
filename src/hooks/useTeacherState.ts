// 교사 관제 상태를 2초마다 가져온다.
import { useCallback } from 'react';
import type { TeacherSessionView } from '../../shared/views';
import { teacherApi } from '../lib/teacherApi';
import { usePolling } from './usePolling';

export function useTeacherState(sessionId: string) {
  const load = useCallback(() => teacherApi.state(sessionId), [sessionId]);
  return usePolling<TeacherSessionView>(load, 2_000);
}
