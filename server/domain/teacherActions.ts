// 교사 조작: 시작, 늦은 모둠 시작, 강제 PASS, 잠금 보조, 자리 회수, 수업 종료 (명세 S-18, 14.2절).
import type { GroupId, PassReason, Role } from '../../shared/types.js';
import { ensure } from './errors.js';
import { listRooms, touch, type RoomState, type SessionDoc } from './model.js';
import { completeMission, finishRoom, isTimeOver, passMission, startRoom } from './progress.js';
import { bothReady, isTerminal } from './rules.js';

export interface StartAllResult {
  startedGroups: GroupId[];
  waitingGroups: GroupId[];
  deadlineAt: number;
}

/** 준비된 모둠을 모두 시작한다. 마감 시각은 모든 모둠이 같다. */
export function startAll(doc: SessionDoc, now: number): StartAllResult {
  ensure(doc.status === 'LOBBY', 'GAME_TERMINAL', '이미 시작했거나 끝난 수업이에요.');
  const rooms = listRooms(doc);
  const readyRooms = rooms.filter(bothReady);
  ensure(readyRooms.length > 0, 'NO_READY_GROUPS');

  doc.status = 'RUNNING';
  doc.startAt = now;
  doc.deadlineAt = now + doc.durationSec * 1000;
  for (const room of readyRooms) startRoom(doc, room, now);
  touch(doc, null);

  return {
    startedGroups: readyRooms.map((room) => room.groupId),
    waitingGroups: rooms.filter((room) => !bothReady(room)).map((room) => room.groupId),
    deadlineAt: doc.deadlineAt,
  };
}

/** 늦게 준비된 모둠을 남은 시간 동안 시작한다. 마감 시각은 새로 주지 않는다. */
export function startGroup(doc: SessionDoc, groupId: GroupId, now: number): void {
  ensure(doc.status === 'RUNNING', 'NOT_READY', '먼저 전체 시작을 눌러 주세요.');
  ensure(!isTimeOver(doc, now), 'TIME_EXPIRED');
  const room = requireRoom(doc, groupId);
  ensure(room.status === 'LOBBY', 'GAME_TERMINAL', '이미 시작한 모둠이에요.');
  ensure(bothReady(room), 'NOT_READY', 'A팀과 B팀이 모두 준비를 눌러야 해요.');
  startRoom(doc, room, now);
}

/** 교사 강제 PASS. 학생 PASS와 한도(1회)를 같이 쓴다. */
export function forcePass(doc: SessionDoc, groupId: GroupId, reason: PassReason, now: number): void {
  const room = requireRoom(doc, groupId);
  ensure(room.status === 'ACTIVE', 'GAME_TERMINAL', '진행 중인 모둠이 아니에요.');
  passMission(doc, room, now, 'TEACHER', reason);
}

/** 정답은 맞혔는데 비밀번호 입력이 안 될 때만, 교사가 잠금을 대신 연다. */
export function assistLock(doc: SessionDoc, groupId: GroupId, now: number): void {
  const room = requireRoom(doc, groupId);
  ensure(room.status === 'ACTIVE', 'GAME_TERMINAL', '진행 중인 모둠이 아니에요.');
  ensure(room.phase === 'LOCK', 'GATE_CLOSED', '학생이 문제를 먼저 맞혀야 잠금을 도울 수 있어요.');
  completeMission(doc, room, now, true);
}

/** 기기 고장 등으로 자리를 비운다. 진행 상황은 그대로 둔다. */
export function revokeSlot(doc: SessionDoc, groupId: GroupId, role: Role): void {
  const room = requireRoom(doc, groupId);
  ensure(!isTerminal(room), 'GAME_TERMINAL', '이미 끝난 모둠이에요.');
  ensure(room.members[role] !== null, 'INVALID_INPUT', '비어 있는 자리예요.');
  room.members[role] = null;
  room.slotEpoch[role] += 1;
  touch(doc, room);
}

/** 수업 종료. 이미 성공했거나 시간 종료된 모둠은 그대로 둔다. */
export function endSession(doc: SessionDoc, now: number): void {
  ensure(doc.status !== 'ENDED', 'GAME_TERMINAL', '이미 끝난 수업이에요.');
  doc.status = 'ENDED';
  doc.endedAt = now;
  for (const room of listRooms(doc)) {
    if (isTerminal(room)) continue;
    const mission = room.currentMission;
    finishRoom(room, 'ENDED');
    room.lastTransition = { kind: 'END', mission, at: now };
    touch(doc, room);
  }
  touch(doc, null);
}

function requireRoom(doc: SessionDoc, groupId: GroupId): RoomState {
  const room = doc.rooms[groupId];
  ensure(room !== undefined, 'INVALID_INPUT', '이번 수업에 없는 모둠이에요.');
  return room;
}
