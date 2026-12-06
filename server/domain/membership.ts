// 학생의 모둠/역할 찾기, 입장, 나가기, 준비 (명세 S-01, S-02, 14.2절).
import { groupNumber } from '../../shared/constants.js';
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

/** 이 학생(uid)이 앉아 있는 모둠과 역할. 없으면 null. */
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
  /** 이미 앉아 있던 자리로 돌아간 경우 true */
  restored: boolean;
}

export function joinSlot(doc: SessionDoc, uid: string, groupId: GroupId, role: Role, now: number): JoinResult {
  // 이미 다른 자리에 앉아 있으면 그 자리로 돌려보낸다 (한 사람이 두 자리를 차지할 수 없음).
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
  touch(doc, room);
  return { groupId, role, epoch, restored: false };
}

export function leaveSlot(doc: SessionDoc, uid: string, epoch: number): void {
  const found = requireMember(doc, uid, epoch);
  ensure(found.room.status === 'LOBBY', 'GAME_TERMINAL', '게임이 시작된 뒤에는 나갈 수 없어요. 선생님에게 말해 주세요.');
  found.room.members[found.role] = null;
  found.room.slotEpoch[found.role] += 1;
  touch(doc, found.room);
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

/** 자리에 앉아 있고, 자리 번호표(epoch)도 맞는 학생만 통과 */
export function requireMember(doc: SessionDoc, uid: string, epoch: number): FoundMember {
  const found = findMember(doc, uid);
  ensure(found !== null, 'FORBIDDEN');
  ensure(found.epoch === epoch, 'STALE_EPOCH');
  return found;
}
