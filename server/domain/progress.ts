import type { MissionId, PassReason } from '../../shared/types.js';
import { ensure } from './errors.js';
import { touch, type RoomState, type SessionDoc } from './model.js';
import { countKeys, isTerminal, nextMission } from './rules.js';

export function startRoom(doc: SessionDoc, room: RoomState, now: number): void {
  room.status = 'ACTIVE';
  room.phase = 'PUZZLE';
  room.currentMission = 'M1';
  room.missions.M1.status = 'IN_PROGRESS';
  room.startAt = now;
  room.deadlineAt = doc.deadlineAt;
  room.lastTransition = { kind: 'START', mission: 'M1', at: now };
  touch(doc, room);
}

export function completeMission(doc: SessionDoc, room: RoomState, now: number, assisted: boolean): void {
  const mission = room.currentMission;
  ensure(mission !== null, 'GATE_CLOSED');
  const progress = room.missions[mission];
  ensure(room.status === 'ACTIVE', 'GAME_TERMINAL');
  ensure(room.phase === 'LOCK' && progress.decodedAt !== null, 'GATE_CLOSED');
  ensure(progress.status === 'IN_PROGRESS', 'STALE_STATE');

  progress.status = 'SOLVED';
  progress.completedAt = now;
  progress.assisted = assisted;
  room.passRequest = null;
  room.keys = countKeys(room);
  room.lastTransition = { kind: 'SOLVE', mission, at: now };

  if (room.keys >= 2) {
    finishRoom(room, 'SUCCESS');
  } else {
    goToNextMission(room, mission);
  }
  touch(doc, room);
}

export function passMission(
  doc: SessionDoc,
  room: RoomState,
  now: number,
  by: 'STUDENTS' | 'TEACHER',
  reason: PassReason | null,
): void {
  const mission = room.currentMission;
  ensure(room.status === 'ACTIVE' && mission !== null, 'GAME_TERMINAL');
  ensure(!room.passUsed, 'PASS_ALREADY_USED');
  ensure(nextMission(mission) !== null, 'PASS_NOT_ALLOWED');

  const progress = room.missions[mission];
  progress.status = 'PASSED';
  progress.passedBy = by;
  progress.passReason = reason;
  progress.completedAt = now;
  room.passUsed = true;
  room.passRequest = null;
  room.lastTransition = { kind: 'PASS', mission, at: now };
  goToNextMission(room, mission);
  touch(doc, room);
}

function goToNextMission(room: RoomState, mission: MissionId): void {
  const next = nextMission(mission);
  ensure(next !== null, 'SERVER_ERROR', '다음 미션이 없습니다');
  room.currentMission = next;
  room.missions[next].status = 'IN_PROGRESS';
  room.phase = 'PUZZLE';
}

export function finishRoom(room: RoomState, status: 'SUCCESS' | 'TIMEOUT' | 'ENDED'): void {
  room.status = status;
  room.phase = 'TERMINAL';
  room.currentMission = null;
  room.passRequest = null;
  if (status === 'TIMEOUT') room.endReason = 'TIMEOUT';
  if (status === 'ENDED') room.endReason = 'TEACHER';
}

export function applyTimeouts(doc: SessionDoc, now: number): void {
  const timeOver = doc.status === 'RUNNING' && doc.deadlineAt !== null && now >= doc.deadlineAt;

  for (const room of Object.values(doc.rooms)) {
    if (!room || isTerminal(room)) continue;

    if (timeOver) {
      const mission = room.currentMission;
      finishRoom(room, 'TIMEOUT');
      room.lastTransition = { kind: 'TIMEOUT', mission, at: now };
      touch(doc, room);
      continue;
    }

    if (room.passRequest && room.passRequest.expiresAt <= now) {
      room.passRequest = null;
      touch(doc, room);
    }
  }
}

export function isTimeOver(doc: SessionDoc, now: number): boolean {
  return doc.deadlineAt !== null && now >= doc.deadlineAt;
}
