import { randomUUID } from 'node:crypto';
import type { ApiError, ApiSuccess, ErrorCode } from '../../shared/api.js';
import { ERROR_MESSAGES, GameError, OperationalError } from '../domain/errors.js';
import { sessionReference } from './sessionRef.js';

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

interface RequestContext {
  route: 'student' | 'teacher';
  operation?: string;
  action?: string;
  sessionId?: string;
  startedAt: number;
}

const TRACKED_REJECTIONS = new Set<ErrorCode>([
  'SLOT_TAKEN', 'STALE_EPOCH', 'STALE_STATE', 'MISSION_MISMATCH', 'GATE_CLOSED', 'REQUEST_ID_CONFLICT', 'RATE_LIMIT',
]);

export function errorResponse(error: unknown, serverNow: number, context: RequestContext): Response {
  let code: ErrorCode = 'SERVER_ERROR';
  let message = ERROR_MESSAGES.SERVER_ERROR;
  let retryAfterMs: number | undefined;

  if (error instanceof GameError) {
    code = error.code;
    message = error.message;
    retryAfterMs = error.retryAfterMs;
  }

  const body: ApiError = { ok: false, serverNow, error: { code, message } };
  if (retryAfterMs !== undefined) body.error.retryAfterMs = retryAfterMs;
  const status = HTTP_STATUS[code];
  if (status >= 500 || TRACKED_REJECTIONS.has(code)) {
    const traceId = randomUUID();
    const event = JSON.stringify({
      event: 'escape_room_request_failure', traceId, route: context.route, operation: context.operation,
      action: context.action, sessionRef: context.sessionId ? sessionReference(context.sessionId) : undefined,
      code, reason: error instanceof OperationalError ? error.reason : code, status,
      durationMs: Math.max(0, serverNow - context.startedAt), at: new Date(serverNow).toISOString(),
    });
    if (status >= 500) console.error(event);
    else console.warn(event);
    body.error.traceId = traceId;
  }
  return new Response(JSON.stringify(body), { status, headers: HEADERS });
}
