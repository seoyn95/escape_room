import { createHash } from 'node:crypto';
import { groupNumber } from '../../shared/constants.js';
import type { EntryEventKind } from '../../shared/sessionAnalytics.js';
import type { GroupId, Role } from '../../shared/types.js';
import { ensure } from './errors.js';
import { listRooms, touch, type RoomState, type SessionDoc } from './model.js';
import { isTerminal } from './rules.js';
import { isTimeOver } from './progress.js';

export interface FoundMember {
  room: RoomState;
  role: Role;
  epoch: number;
}

export function findMember(doc: SessionDoc, uid: string): FoundMember | null {
  for (const room of listRooms(doc)) {
    for (const role of ['A', 'B'] as const) {
      const member = room.members[role];
      if (member && member.uid === uid) return { room, role, epoch: member.epoch };
    }
  }
  return null;
}

export interface JoinResult {
  groupId: GroupId;
  role: Role;
  epoch: number;
  restored: boolean;
}

const MAX_ENTRY_EVENTS_PER_ROOM = 100;
const MAX_TRACKED_DEVICES = 1000;

function recordEntryEvent(room: RoomState, role: Role, kind: EntryEventKind, at: number): void {
  const events = (room.entryEvents ??= []);
  if (events.length === MAX_ENTRY_EVENTS_PER_ROOM) events.shift();
  events.push({ role, kind, at });
}

function deviceKey(doc: SessionDoc, uid: string): string {
  return createHash('sha256').update(doc.sessionId + ':' + uid).digest('base64url');
}

export function readParticipation(doc: SessionDoc): NonNullable<SessionDoc['participation']> {
  if (doc.participation) return doc.participation;
  const deviceKeys = new Set<string>();
  for (const room of listRooms(doc)) {
    for (const member of Object.values(room.members)) {
      if (member) deviceKeys.add(deviceKey(doc, member.uid));
    }
  }
  return { deviceKeys: [...deviceKeys], partial: true };
}

export function joinSlot(doc: SessionDoc, uid: string, groupId: GroupId, role: Role, now: number): JoinResult {
  const existing = findMember(doc, uid);
  if (existing) {
    return { groupId: existing.room.groupId, role: existing.role, epoch: existing.epoch, restored: true };
  }

  ensure(doc.status !== 'ENDED', 'GAME_TERMINAL', '수업이 종료되었어요.');
  ensure(!(doc.status === 'RUNNING' && isTimeOver(doc, now)), 'TIME_EXPIRED');
  const room = doc.rooms[groupId];
  ensure(room !== undefined, 'INVALID_INPUT', `${groupNumber(groupId)}모둠은 이번 수업에 없어요.`);
  ensure(!isTerminal(room), 'GAME_TERMINAL');
  ensure(room.members[role] === null, 'SLOT_TAKEN');

  room.slotEpoch[role] += 1;
  const epoch = room.slotEpoch[role];
  room.members[role] = { uid, ready: false, epoch, joinedAt: now };
  const participation = (doc.participation ??= readParticipation(doc));
  const key = deviceKey(doc, uid);
  if (!participation.deviceKeys.includes(key)) {
    if (participation.deviceKeys.length < MAX_TRACKED_DEVICES) participation.deviceKeys.push(key);
    else participation.partial = true;
  }
  recordEntryEvent(room, role, 'JOIN', now);
  touch(doc, room);
  return { groupId, role, epoch, restored: false };
}

export function leaveSlot(doc: SessionDoc, uid: string, epoch: number, now: number): void {
  const found = requireMember(doc, uid, epoch);
  ensure(found.room.status === 'LOBBY', 'GAME_TERMINAL', '게임이 시작된 뒤에는 나갈 수 없어요. 선생님에게 말해 주세요.');
  clearSlot(doc, found.room, found.role, 'LEAVE', now);
}

export function clearSlot(doc: SessionDoc, room: RoomState, role: Role, kind: 'LEAVE' | 'REVOKE', now: number): void {
  doc.participation ??= readParticipation(doc);
  room.members[role] = null;
  room.slotEpoch[role] += 1;
  recordEntryEvent(room, role, kind, now);
  touch(doc, room);
}

export function setReady(doc: SessionDoc, uid: string, epoch: number, ready: boolean): void {
  const found = requireMember(doc, uid, epoch);
  ensure(found.room.status === 'LOBBY', 'GAME_TERMINAL', '이미 게임이 시작되었어요.');
  const member = found.room.members[found.role];
  if (member && member.ready !== ready) {
    member.ready = ready;
    touch(doc, found.room);
  }
}

export function requireMember(doc: SessionDoc, uid: string, epoch: number): FoundMember {
  const found = findMember(doc, uid);
  ensure(found !== null, 'FORBIDDEN');
  ensure(found.epoch === epoch, 'STALE_EPOCH');
  return found;
}
