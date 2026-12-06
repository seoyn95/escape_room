// 교사 화면에서 쓰는 서버 요청 모음. 교사 토큰은 탭을 닫으면 사라지는 sessionStorage에 둔다.
import type { GroupId, PassReason, Role } from '../../shared/types';
import type { SessionListItem, TeacherSessionView } from '../../shared/views';
import { postApi } from './apiClient';
import { newRequestId } from './randomId';

const TOKEN_KEY = 'fer.teacherToken';

export function getTeacherToken(): string | null {
  try {
    const raw = sessionStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const expiresAt = Number(raw.split('.')[0]);
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;
    return raw;
  } catch {
    return null;
  }
}

export function saveTeacherToken(token: string | null): void {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // 저장소를 못 쓰면 새로고침 때 다시 로그인하면 된다
  }
}

const send = <T>(body: object) => postApi<T>('/api/teacher', body, getTeacherToken());
const withId = (body: object) => ({ ...body, requestId: newRequestId() });

export const teacherApi = {
  login: (password: string) => postApi<{ token: string; expiresAt: number }>('/api/teacher', { op: 'login', password }, null),
  listSessions: () => send<SessionListItem[]>({ op: 'listSessions' }),
  createSession: (title: string, groupCount: number, durationSec: number) =>
    send<{ sessionId: string }>(withId({ op: 'createSession', title, groupCount, durationSec })),
  state: (sessionId: string) => send<TeacherSessionView>({ op: 'state', sessionId }),
  startAll: (sessionId: string) => send(withId({ op: 'startAll', sessionId })),
  startGroup: (sessionId: string, groupId: GroupId) => send(withId({ op: 'startGroup', sessionId, groupId })),
  forcePass: (sessionId: string, groupId: GroupId, reason: PassReason) =>
    send(withId({ op: 'forcePass', sessionId, groupId, reason })),
  assistLock: (sessionId: string, groupId: GroupId) => send(withId({ op: 'assistLock', sessionId, groupId })),
  revokeSlot: (sessionId: string, groupId: GroupId, role: Role) => send(withId({ op: 'revokeSlot', sessionId, groupId, role })),
  endSession: (sessionId: string) => send(withId({ op: 'endSession', sessionId })),
  deleteSession: (sessionId: string) => send(withId({ op: 'deleteSession', sessionId, confirm: true })),
};
