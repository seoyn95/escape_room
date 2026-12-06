// 학생 화면에서 쓰는 서버 요청 모음.
import type { ActionEnvelope, ActionResult } from '../../shared/api';
import type { GroupId, Role } from '../../shared/types';
import type { EntryState, StudentState } from '../../shared/views';
import { postApi } from './apiClient';
import { getDeviceToken } from './deviceToken';
import { newRequestId } from './randomId';

const send = <T>(body: object) => postApi<T>('/api/student', body, getDeviceToken());

export const studentApi = {
  entry: (sessionId: string) => send<EntryState>({ op: 'entry', sessionId }),

  join: (sessionId: string, groupId: GroupId, role: Role) =>
    send<{ groupId: GroupId; role: Role; epoch: number; restored: boolean }>({
      op: 'join',
      sessionId,
      groupId,
      role,
      requestId: newRequestId(),
    }),

  leave: (sessionId: string, membershipEpoch: number) =>
    send<{ left: true }>({ op: 'leave', sessionId, membershipEpoch, requestId: newRequestId() }),

  ready: (sessionId: string, membershipEpoch: number, ready: boolean) =>
    send<{ ready: boolean }>({ op: 'ready', sessionId, ready, membershipEpoch, requestId: newRequestId() }),

  state: (sessionId: string) => send<StudentState>({ op: 'state', sessionId }),

  action: (sessionId: string, envelope: ActionEnvelope) => send<ActionResult>({ op: 'action', sessionId, envelope }),
};
