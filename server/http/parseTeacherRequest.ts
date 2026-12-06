// 교사 요청 본문을 검사해서 정해진 모양(TeacherRequest)으로 바꾼다.
import type { TeacherRequest } from '../../shared/api.js';
import { ACTIVITY_DURATIONS_SEC, GAME_RULES, GROUP_IDS, ROLES } from '../../shared/constants.js';
import { GameError } from '../domain/errors.js';
import { asObject, readInt, readOneOf, readString, REQUEST_ID_PATTERN, SESSION_ID_PATTERN } from './validate.js';

const OPS = [
  'login',
  'listSessions',
  'createSession',
  'state',
  'startAll',
  'startGroup',
  'forcePass',
  'assistLock',
  'revokeSlot',
  'endSession',
  'deleteSession',
] as const;

/** 교사 요청에 올 수 있는 모든 칸 이름 */
const ALL_KEYS = ['op', 'password', 'title', 'groupCount', 'durationSec', 'requestId', 'sessionId', 'groupId', 'reason', 'role', 'confirm'];

export function parseTeacherRequest(body: unknown): TeacherRequest {
  const op = readOneOf(asObject(body, [...ALL_KEYS]), 'op', OPS);
  const pick = (keys: string[]) => asObject(body, ['op', ...keys]);
  const sessionId = (fields: Record<string, unknown>) => readString(fields, 'sessionId', SESSION_ID_PATTERN);
  const requestId = (fields: Record<string, unknown>) => readString(fields, 'requestId', REQUEST_ID_PATTERN);

  switch (op) {
    case 'login': {
      const f = pick(['password']);
      return { op, password: readString(f, 'password', undefined, 200) };
    }
    case 'listSessions':
      pick([]);
      return { op };
    case 'createSession': {
      const f = pick(['title', 'groupCount', 'durationSec', 'requestId']);
      const title = readString(f, 'title', undefined, 40).trim();
      if (title.length === 0) throw new GameError('INVALID_INPUT', '수업 이름을 입력하세요.');
      const durationSec = ACTIVITY_DURATIONS_SEC.find((seconds) => seconds === f.durationSec);
      if (durationSec === undefined) throw new GameError('INVALID_INPUT', '활동 시간은 5분부터 10분까지 1분 단위로 선택하세요.');
      return {
        op,
        title,
        groupCount: readInt(f, 'groupCount', GAME_RULES.minGroups, GAME_RULES.maxGroups),
        durationSec,
        requestId: requestId(f),
      };
    }
    case 'state': {
      const f = pick(['sessionId']);
      return { op, sessionId: sessionId(f) };
    }
    case 'startAll':
    case 'endSession': {
      const f = pick(['sessionId', 'requestId']);
      return { op, sessionId: sessionId(f), requestId: requestId(f) };
    }
    case 'startGroup':
    case 'assistLock': {
      const f = pick(['sessionId', 'groupId', 'requestId']);
      return { op, sessionId: sessionId(f), groupId: readOneOf(f, 'groupId', GROUP_IDS), requestId: requestId(f) };
    }
    case 'forcePass': {
      const f = pick(['sessionId', 'groupId', 'reason', 'requestId']);
      return {
        op,
        sessionId: sessionId(f),
        groupId: readOneOf(f, 'groupId', GROUP_IDS),
        reason: readOneOf(f, 'reason', ['technical_issue', 'time_management'] as const),
        requestId: requestId(f),
      };
    }
    case 'revokeSlot': {
      const f = pick(['sessionId', 'groupId', 'role', 'requestId']);
      return {
        op,
        sessionId: sessionId(f),
        groupId: readOneOf(f, 'groupId', GROUP_IDS),
        role: readOneOf(f, 'role', ROLES),
        requestId: requestId(f),
      };
    }
    case 'deleteSession': {
      const f = pick(['sessionId', 'confirm', 'requestId']);
      if (f.confirm !== true) throw new GameError('INVALID_INPUT', '삭제 확인이 필요해요.');
      return { op, sessionId: sessionId(f), confirm: true, requestId: requestId(f) };
    }
  }
}
