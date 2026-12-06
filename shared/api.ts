// 화면과 서버가 주고받는 요청/응답 모양 (명세 15절).
// 실제 주소는 두 개뿐이다: POST /api/student, POST /api/teacher
// 요청 본문의 op 값으로 어떤 일을 할지 정한다.
import type { GroupId, MissionId, ObjectId, PassReason, RecordId, Role, TokenId, Verb } from './types';

// ---------- 학생 행동 (게임 안) ----------

export type StudentAction =
  | { type: 'DISCOVER_OBJECT'; objectId: ObjectId }
  | { type: 'OPEN_RECORD' }
  | { type: 'OPEN_MESSAGES' }
  | { type: 'SUBMIT_PUZZLE'; answer: PuzzleAnswer }
  | { type: 'SUBMIT_LOCK'; pin: string }
  | { type: 'REQUEST_PASS' }
  | { type: 'ACCEPT_PASS'; passRequestId: string }
  | { type: 'DECLINE_PASS'; passRequestId: string }
  | { type: 'CANCEL_PASS'; passRequestId: string }
  | { type: 'USE_HINT'; target: 'puzzle' | 'lock' };

export type PuzzleAnswer =
  | { kind: 'M1'; tokens: TokenId[] }
  | { kind: 'M2'; verbs: Verb[] }
  | { kind: 'M3'; recordId: RecordId };

export interface ActionEnvelope {
  requestId: string;
  expectedRevision: number;
  expectedMission: MissionId;
  membershipEpoch: number;
  action: StudentAction;
}

// ---------- 학생 요청 ----------

export type StudentRequest =
  | { op: 'entry'; sessionId: string }
  | { op: 'join'; sessionId: string; groupId: GroupId; role: Role; requestId: string }
  | { op: 'leave'; sessionId: string; membershipEpoch: number; requestId: string }
  | { op: 'ready'; sessionId: string; ready: boolean; membershipEpoch: number; requestId: string }
  | { op: 'state'; sessionId: string }
  | { op: 'action'; sessionId: string; envelope: ActionEnvelope };

export type ActionOutcome =
  | 'CORRECT'
  | 'WRONG'
  | 'FOUND'
  | 'NOTHING'
  | 'ALREADY'
  | 'OPENED'
  | 'SOLVED'
  | 'PASS_REQUESTED'
  | 'PASS_PENDING'
  | 'PASSED'
  | 'PASS_DECLINED'
  | 'PASS_CANCELLED'
  | 'HINT_SHOWN';

export interface ActionResult {
  outcome: ActionOutcome;
  message: string | null;
}

// ---------- 교사 요청 ----------

export type TeacherRequest =
  | { op: 'login'; password: string }
  | { op: 'listSessions' }
  | { op: 'createSession'; title: string; groupCount: number; durationSec: number; requestId: string }
  | { op: 'state'; sessionId: string }
  | { op: 'startAll'; sessionId: string; requestId: string }
  | { op: 'startGroup'; sessionId: string; groupId: GroupId; requestId: string }
  | { op: 'forcePass'; sessionId: string; groupId: GroupId; reason: PassReason; requestId: string }
  | { op: 'assistLock'; sessionId: string; groupId: GroupId; requestId: string }
  | { op: 'revokeSlot'; sessionId: string; groupId: GroupId; role: Role; requestId: string }
  | { op: 'endSession'; sessionId: string; requestId: string }
  | { op: 'deleteSession'; sessionId: string; confirm: true; requestId: string };

// ---------- 응답 ----------

export type ErrorCode =
  | 'INVALID_INPUT'
  | 'AUTH_REQUIRED'
  | 'FORBIDDEN'
  | 'SESSION_NOT_FOUND'
  | 'SESSION_EXPIRED'
  | 'SLOT_TAKEN'
  | 'NOT_READY'
  | 'NO_READY_GROUPS'
  | 'WRONG_ROLE'
  | 'STALE_EPOCH'
  | 'STALE_STATE'
  | 'MISSION_MISMATCH'
  | 'GATE_CLOSED'
  | 'PASS_ALREADY_USED'
  | 'PASS_REQUEST_EXPIRED'
  | 'PASS_NOT_ALLOWED'
  | 'REQUEST_ID_CONFLICT'
  | 'TIME_EXPIRED'
  | 'GAME_TERMINAL'
  | 'COOLDOWN'
  | 'RATE_LIMIT'
  | 'TEMPORARY_UNAVAILABLE'
  | 'SERVER_ERROR';

export interface ApiSuccess<T> {
  ok: true;
  serverNow: number;
  revision?: number;
  data: T;
}

export interface ApiError {
  ok: false;
  serverNow: number;
  error: { code: ErrorCode; message: string; retryAfterMs?: number };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;
