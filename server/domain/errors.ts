import type { ErrorCode } from '../../shared/api.js';

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  INVALID_INPUT: '입력 형식이 올바르지 않아요.',
  AUTH_REQUIRED: '다시 접속해 주세요.',
  FORBIDDEN: '이 화면의 역할이 변경되었어요. 선생님에게 확인하세요.',
  SESSION_NOT_FOUND: '수업을 찾을 수 없어요. QR을 다시 확인하세요.',
  SESSION_EXPIRED: '수업이 종료되었거나 링크가 만료되었어요.',
  SLOT_TAKEN: '이미 사용 중인 화면입니다. 다른 역할을 선택하거나 선생님에게 문의하세요.',
  NOT_READY: '아직 시작할 수 없어요. 친구의 접속과 준비를 기다려 주세요.',
  NO_READY_GROUPS: '준비를 마친 모둠이 없어요.',
  WRONG_ROLE: '지금은 친구 화면에서 할 일이에요.',
  STALE_EPOCH: '이 화면의 역할이 변경되었어요. 다시 입장해 주세요.',
  STALE_STATE: '화면이 바뀌었어요. 다시 시도해 주세요.',
  MISSION_MISMATCH: '이미 다음 문제로 넘어갔어요.',
  GATE_CLOSED: '친구가 단서를 확인하거나 문제를 풀 때까지 기다려 주세요.',
  PASS_ALREADY_USED: 'PASS는 이미 사용했어요.',
  PASS_REQUEST_EXPIRED: 'PASS 요청 시간이 지났어요. 필요하면 다시 요청하세요.',
  PASS_NOT_ALLOWED: '이 문제에서는 PASS를 쓸 수 없어요.',
  REQUEST_ID_CONFLICT: '요청이 겹쳤어요. 다시 시도해 주세요.',
  TIME_EXPIRED: '활동 시간이 끝났어요.',
  GAME_TERMINAL: '이미 활동이 끝났어요.',
  COOLDOWN: '잠깐 기다린 뒤 다시 시도하세요.',
  RATE_LIMIT: '요청이 너무 많아요. 선생님에게 알려 주세요.',
  TEMPORARY_UNAVAILABLE: '연결을 확인하고 다시 시도하세요.',
  SERVER_ERROR: '문제가 생겼어요. 잠시 뒤 다시 시도하세요.',
};

export class GameError extends Error {
  readonly code: ErrorCode;
  readonly retryAfterMs: number | undefined;

  constructor(code: ErrorCode, message?: string, retryAfterMs?: number) {
    super(message ?? ERROR_MESSAGES[code]);
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}

type OperationalReason = 'REDIS_NOT_CONFIGURED' | 'REDIS_READ_FAILED' | 'REDIS_WRITE_FAILED'
  | 'TEACHER_PASSWORD_NOT_CONFIGURED' | 'SESSION_WRITE_CONFLICT' | 'SESSION_INDEX_CONFLICT' | 'SESSION_ID_COLLISION';

export class OperationalError extends GameError {
  constructor(readonly reason: OperationalReason, code: 'SERVER_ERROR' | 'TEMPORARY_UNAVAILABLE' = 'SERVER_ERROR', message?: string) {
    super(code, message);
  }
}

export function ensure(condition: boolean, code: ErrorCode, message?: string): asserts condition {
  if (!condition) throw new GameError(code, message);
}
