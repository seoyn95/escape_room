// 응답 만들기 (명세 15.1절 응답 모양). 게임 응답은 캐시하지 않는다.
import type { ApiError, ApiSuccess, ErrorCode } from '../../shared/api.js';
import { ERROR_MESSAGES, GameError } from '../domain/errors.js';

const HTTP_STATUS: Record<ErrorCode, number> = {
  INVALID_INPUT: 400,
  AUTH_REQUIRED: 401,
  FORBIDDEN: 403,
  WRONG_ROLE: 403,
  STALE_EPOCH: 403,
  SESSION_NOT_FOUND: 404,
  SESSION_EXPIRED: 410,
  SLOT_TAKEN: 409,
  NOT_READY: 409,
  NO_READY_GROUPS: 409,
  STALE_STATE: 409,
  MISSION_MISMATCH: 409,
  GATE_CLOSED: 409,
  PASS_ALREADY_USED: 409,
  PASS_REQUEST_EXPIRED: 409,
  PASS_NOT_ALLOWED: 409,
  REQUEST_ID_CONFLICT: 409,
  TIME_EXPIRED: 409,
  GAME_TERMINAL: 409,
  COOLDOWN: 429,
  RATE_LIMIT: 429,
  TEMPORARY_UNAVAILABLE: 503,
  SERVER_ERROR: 500,
};

const HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

export function okResponse<T>(data: T, serverNow: number, revision?: number): Response {
  const body: ApiSuccess<T> = { ok: true, serverNow, data };
  if (revision !== undefined) body.revision = revision;
  return new Response(JSON.stringify(body), { status: 200, headers: HEADERS });
}

/** 어떤 오류든 학생에게 보여 줄 수 있는 응답으로 바꾼다. 내부 정보(경로, 스택)는 내보내지 않는다. */
export function errorResponse(error: unknown, serverNow: number): Response {
  let code: ErrorCode = 'SERVER_ERROR';
  let message = ERROR_MESSAGES.SERVER_ERROR;
  let retryAfterMs: number | undefined;

  if (error instanceof GameError) {
    code = error.code;
    message = error.message;
    retryAfterMs = error.retryAfterMs;
  } else {
    // 예상 못 한 오류는 서버 기록에만 남긴다 (정답이나 비밀번호는 담기지 않는 오류 메시지만)
    console.error('[server error]', error instanceof Error ? error.message : 'unknown');
  }

  const body: ApiError = { ok: false, serverNow, error: { code, message } };
  if (retryAfterMs !== undefined) body.error.retryAfterMs = retryAfterMs;
  return new Response(JSON.stringify(body), { status: HTTP_STATUS[code], headers: HEADERS });
}
