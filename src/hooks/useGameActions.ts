// 게임 행동을 서버에 보낸다.
// 화면이 보고 있던 미션, 자리 번호표를 함께 보내서, 이미 바뀐 상황에 잘못 적용되지 않게 한다.
// 연결이 끊겨 실패하면 같은 요청 번호로 한 번 더 보낸다 (서버가 중복 처리하지 않음).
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
