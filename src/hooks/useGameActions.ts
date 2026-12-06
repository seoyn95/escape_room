import { useCallback, useEffect, useRef } from 'react';
import type { ActionEnvelope, ActionResult, ApiResponse, StudentAction } from '../../shared/api';
import type { StudentState } from '../../shared/views';
import { newRequestId } from '../lib/randomId';
import { studentApi } from '../lib/studentApi';

export type SendAction = (action: StudentAction) => Promise<ApiResponse<ActionResult>>;

export function useGameActions(sessionId: string, state: StudentState | null, refresh: () => Promise<void>): SendAction {
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  return useCallback(
    async (action: StudentAction) => {
      const current = stateRef.current;
      if (!current?.me || !current.room) {
        return { ok: false, serverNow: Date.now(), error: { code: 'NOT_READY', message: '잠시 뒤 다시 시도하세요.' } };
      }
      const envelope: ActionEnvelope = {
        requestId: newRequestId(),
        expectedRevision: current.room.revision,
        expectedMission: current.room.mission ?? 'M1',
        membershipEpoch: current.me.epoch,
        action,
      };

      let result = await studentApi.action(sessionId, envelope);
      if (!result.ok && result.error.code === 'TEMPORARY_UNAVAILABLE') {
        result = await studentApi.action(sessionId, envelope);
      }
      await refresh();
      return result;
    },
    [sessionId, refresh],
  );
}
