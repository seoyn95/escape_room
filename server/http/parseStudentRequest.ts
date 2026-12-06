// 학생 요청 본문을 검사해서 정해진 모양(StudentRequest)으로 바꾼다.
import type { ActionEnvelope, PuzzleAnswer, StudentAction, StudentRequest } from '../../shared/api.js';
import { GROUP_IDS, MISSION_IDS, OBJECT_IDS, RECORD_IDS, ROLES, VERBS } from '../../shared/constants.js';
import type { TokenId } from '../../shared/types.js';
import { TOKENS } from '../../shared/vocabulary.js';
import { GameError } from '../domain/errors.js';
import {
  asObject,
  readArrayOf,
  readBool,
  readInt,
  readOneOf,
  readString,
  REQUEST_ID_PATTERN,
  SESSION_ID_PATTERN,
  type Fields,
} from './validate.js';

const TOKEN_IDS = Object.keys(TOKENS) as TokenId[];
const OPS = ['entry', 'join', 'leave', 'ready', 'state', 'action'] as const;

export function parseStudentRequest(body: unknown): StudentRequest {
  const op = readOneOf(asObject(body, ['op', 'sessionId', 'groupId', 'role', 'requestId', 'membershipEpoch', 'ready', 'envelope']), 'op', OPS);
  const sessionOnly = (extra: string[]) => {
    const fields = asObject(body, ['op', 'sessionId', ...extra]);
    return { fields, sessionId: readString(fields, 'sessionId', SESSION_ID_PATTERN) };
  };

  switch (op) {
    case 'entry':
    case 'state': {
      const { sessionId } = sessionOnly([]);
      return { op, sessionId };
    }
    case 'join': {
      const { fields, sessionId } = sessionOnly(['groupId', 'role', 'requestId']);
      return {
        op,
        sessionId,
        groupId: readOneOf(fields, 'groupId', GROUP_IDS),
        role: readOneOf(fields, 'role', ROLES),
        requestId: readString(fields, 'requestId', REQUEST_ID_PATTERN),
      };
    }
    case 'leave': {
      const { fields, sessionId } = sessionOnly(['membershipEpoch', 'requestId']);
      return {
        op,
        sessionId,
        membershipEpoch: readInt(fields, 'membershipEpoch', 1, 1_000_000),
        requestId: readString(fields, 'requestId', REQUEST_ID_PATTERN),
      };
    }
    case 'ready': {
      const { fields, sessionId } = sessionOnly(['ready', 'membershipEpoch', 'requestId']);
      return {
        op,
        sessionId,
        ready: readBool(fields, 'ready'),
        membershipEpoch: readInt(fields, 'membershipEpoch', 1, 1_000_000),
        requestId: readString(fields, 'requestId', REQUEST_ID_PATTERN),
      };
    }
    case 'action': {
      const { fields, sessionId } = sessionOnly(['envelope']);
      return { op, sessionId, envelope: parseEnvelope(fields.envelope) };
    }
  }
}

function parseEnvelope(value: unknown): ActionEnvelope {
  const fields = asObject(value, ['requestId', 'expectedRevision', 'expectedMission', 'membershipEpoch', 'action'], 'envelope');
  return {
    requestId: readString(fields, 'requestId', REQUEST_ID_PATTERN),
    expectedRevision: readInt(fields, 'expectedRevision', 0, 1_000_000_000),
    expectedMission: readOneOf(fields, 'expectedMission', MISSION_IDS),
    membershipEpoch: readInt(fields, 'membershipEpoch', 1, 1_000_000),
    action: parseAction(fields.action),
  };
}

const ACTION_TYPES = [
  'DISCOVER_OBJECT',
  'OPEN_RECORD',
  'OPEN_MESSAGES',
  'SUBMIT_PUZZLE',
  'SUBMIT_LOCK',
  'REQUEST_PASS',
  'ACCEPT_PASS',
  'DECLINE_PASS',
  'CANCEL_PASS',
  'USE_HINT',
] as const;

function parseAction(value: unknown): StudentAction {
  const loose = asObject(value, ['type', 'objectId', 'answer', 'pin', 'passRequestId', 'target'], 'action');
  const type = readOneOf(loose, 'type', ACTION_TYPES);
  const only = (keys: string[]): Fields => asObject(value, ['type', ...keys], 'action');

  switch (type) {
    case 'DISCOVER_OBJECT':
      return { type, objectId: readOneOf(only(['objectId']), 'objectId', OBJECT_IDS) };
    case 'OPEN_RECORD':
    case 'OPEN_MESSAGES':
    case 'REQUEST_PASS':
      only([]);
      return { type };
    case 'SUBMIT_PUZZLE':
      return { type, answer: parseAnswer(only(['answer']).answer) };
    case 'SUBMIT_LOCK':
      return { type, pin: readString(only(['pin']), 'pin', /^[0-9]{1,6}$/, 6) };
    case 'ACCEPT_PASS':
    case 'DECLINE_PASS':
    case 'CANCEL_PASS':
      return { type, passRequestId: readString(only(['passRequestId']), 'passRequestId', REQUEST_ID_PATTERN) };
    case 'USE_HINT':
      return { type, target: readOneOf(only(['target']), 'target', ['puzzle', 'lock'] as const) };
    default:
      throw new GameError('INVALID_INPUT');
  }
}

function parseAnswer(value: unknown): PuzzleAnswer {
  const loose = asObject(value, ['kind', 'tokens', 'verbs', 'recordId'], 'answer');
  const kind = readOneOf(loose, 'kind', MISSION_IDS);
  if (kind === 'M1') {
    const fields = asObject(value, ['kind', 'tokens'], 'answer');
    return { kind, tokens: readArrayOf(fields, 'tokens', TOKEN_IDS, 4) };
  }
  if (kind === 'M2') {
    const fields = asObject(value, ['kind', 'verbs'], 'answer');
    return { kind, verbs: readArrayOf(fields, 'verbs', VERBS, 8) };
  }
  const fields = asObject(value, ['kind', 'recordId'], 'answer');
  return { kind, recordId: readOneOf(fields, 'recordId', RECORD_IDS) };
}
