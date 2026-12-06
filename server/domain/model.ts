import { GROUP_IDS } from '../../shared/constants.js';
import type {
  EndReason,
  GroupId,
  MissionId,
  MissionStatus,
  ObjectId,
  PassReason,
  Phase,
  Role,
  RoomStatus,
  SessionStatus,
} from '../../shared/types.js';
import type { ActionResult, StudentAction } from '../../shared/api.js';
import type { EntryEventKind } from '../../shared/sessionAnalytics.js';
import { CONTENT_VERSION } from '../content/fixtures.js';

export interface MemberState {
  uid: string;
  ready: boolean;
  epoch: number;
  joinedAt: number;
}

export interface PassRequestState {
  id: string;
  mission: MissionId;
  requester: Role;
  expiresAt: number;
}

export interface MissionProgress {
  status: MissionStatus;
  puzzleAttempts: number;
  lockAttempts: number;
  discoveredObjects: ObjectId[];
  recordOpened: boolean;
  messagesOpened: boolean;
  decodedAt: number | null;
  completedAt: number | null;
  lastWrongPuzzleAt: number | null;
  lastWrongLockAt: number | null;
  puzzleHintUsed: boolean;
  lockHintUsed: boolean;
  assisted: boolean;
  passedBy: 'STUDENTS' | 'TEACHER' | null;
  passReason: PassReason | null;
}

export interface ProcessedRequest {
  digest: string;
  result: ActionResult;
  event?: { at: number; role: Role; mission: MissionId; action: StudentAction['type'] };
}

export interface LastTransition {
  kind: 'START' | 'SOLVE' | 'PASS' | 'TIMEOUT' | 'END';
  mission: MissionId | null;
  at: number;
}

export interface RoomState {
  groupId: GroupId;
  status: RoomStatus;
  phase: Phase;
  currentMission: MissionId | null;
  members: Record<Role, MemberState | null>;
  slotEpoch: Record<Role, number>;
  entryEvents?: { role: Role; kind: EntryEventKind; at: number }[];
  missions: Record<MissionId, MissionProgress>;
  keys: number;
  passUsed: boolean;
  passRequest: PassRequestState | null;
  startAt: number | null;
  deadlineAt: number | null;
  endReason: EndReason | null;
  revision: number;
  lastTransition: LastTransition | null;
  processed: Record<string, ProcessedRequest>;
}

export interface SessionDoc {
  schemaVersion: 1;
  contentVersion: string;
  sessionId: string;
  title: string;
  groupCount: number;
  durationSec: number;
  status: SessionStatus;
  createdAt: number;
  startAt: number | null;
  deadlineAt: number | null;
  endedAt: number | null;
  expiresAt: number;
  revision: number;
  rooms: Partial<Record<GroupId, RoomState>>;
  participation?: { deviceKeys: string[]; partial: boolean };
}

export const SESSION_PLAY_LIFETIME_MS = 24 * 60 * 60 * 1000;
export const SESSION_STORAGE_TTL_SEC = 7 * 24 * 60 * 60;
export const MAX_PROCESSED_PER_ROOM = 200;

export function newMissionProgress(): MissionProgress {
  return {
    status: 'NOT_REACHED',
    puzzleAttempts: 0,
    lockAttempts: 0,
    discoveredObjects: [],
    recordOpened: false,
    messagesOpened: false,
    decodedAt: null,
    completedAt: null,
    lastWrongPuzzleAt: null,
    lastWrongLockAt: null,
    puzzleHintUsed: false,
    lockHintUsed: false,
    assisted: false,
    passedBy: null,
    passReason: null,
  };
}

export function newRoom(groupId: GroupId): RoomState {
  return {
    groupId,
    status: 'LOBBY',
    phase: 'WAITING',
    currentMission: null,
    members: { A: null, B: null },
    slotEpoch: { A: 0, B: 0 },
    missions: { M1: newMissionProgress(), M2: newMissionProgress(), M3: newMissionProgress() },
    keys: 0,
    passUsed: false,
    passRequest: null,
    startAt: null,
    deadlineAt: null,
    endReason: null,
    revision: 0,
    lastTransition: null,
    processed: {},
  };
}

export function newSessionDoc(input: {
  sessionId: string;
  title: string;
  groupCount: number;
  durationSec: number;
  now: number;
}): SessionDoc {
  const rooms: Partial<Record<GroupId, RoomState>> = {};
  for (const groupId of GROUP_IDS.slice(0, input.groupCount)) {
    rooms[groupId] = newRoom(groupId);
  }
  return {
    schemaVersion: 1,
    contentVersion: CONTENT_VERSION,
    sessionId: input.sessionId,
    title: input.title,
    groupCount: input.groupCount,
    durationSec: input.durationSec,
    status: 'LOBBY',
    createdAt: input.now,
    startAt: null,
    deadlineAt: null,
    endedAt: null,
    expiresAt: input.now + SESSION_PLAY_LIFETIME_MS,
    revision: 0,
    rooms,
    participation: { deviceKeys: [], partial: false },
  };
}

export function listRooms(doc: SessionDoc): RoomState[] {
  return GROUP_IDS.map((id) => doc.rooms[id]).filter((room): room is RoomState => room !== undefined);
}

export function touch(doc: SessionDoc, room: RoomState | null): void {
  doc.revision += 1;
  if (room) room.revision += 1;
}
