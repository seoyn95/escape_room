// 모둠 진행 상태를 바꾸는 함수들: 시작, 미션 해결, PASS (명세 3절, 14.3절).
// 모든 검사를 먼저 하고, 검사를 통과한 뒤에만 상태를 고친다.
import type { MissionId, PassReason } from '../../shared/types.js';
import { ensure } from './errors.js';
import { touch, type RoomState, type SessionDoc } from './model.js';
import { countKeys, isTerminal, nextMission } from './rules.js';

/** 모둠을 M1부터 시작한다. 시간은 세션 공통 마감 시각을 쓴다. */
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

/** 비밀번호까지 맞혀 미션을 해결한다. 열쇠 2개면 바로 성공. */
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

/** PASS를 확정한다. 열쇠는 주지 않는다. */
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
  // 규칙상 M3를 해결하면 항상 열쇠가 2개가 되므로 여기 올 수 없다.
  ensure(next !== null, 'SERVER_ERROR', '다음 미션이 없습니다');
  room.currentMission = next;
  room.missions[next].status = 'IN_PROGRESS';
  room.phase = 'PUZZLE';
}

/** 모둠을 끝낸다 (성공, 시간 종료, 교사 종료). */
export function finishRoom(room: RoomState, status: 'SUCCESS' | 'TIMEOUT' | 'ENDED'): void {
  room.status = status;
  room.phase = 'TERMINAL';
  room.currentMission = null;
  room.passRequest = null;
  if (status === 'TIMEOUT') room.endReason = 'TIMEOUT';
  if (status === 'ENDED') room.endReason = 'TEACHER';
}

/**
 * 시간이 지난 것들을 정리한다. 모든 요청 처리 전에 먼저 부른다 (명세 14.4절).
 * - 마감 시각이 지난 모둠은 TIMEOUT
 * - 시간이 지난 PASS 요청은 지운다
 */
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

/** 지금 시각이 마감 이후인가 */
export function isTimeOver(doc: SessionDoc, now: number): boolean {
  return doc.deadlineAt !== null && now >= doc.deadlineAt;
}
