// 테스트에서 반복해서 쓰는 준비 함수들.
import { expect } from 'vitest';
import type { ErrorCode, StudentAction } from '../../shared/api';
import type { GroupId } from '../../shared/types';
import { GameError } from '../../server/domain/errors';
import { joinSlot, findMember, setReady } from '../../server/domain/membership';
import { newSessionDoc, type SessionDoc } from '../../server/domain/model';
import { runStudentAction } from '../../server/domain/studentAction';
import { startAll } from '../../server/domain/teacherActions';

/** 테스트 기준 시각 */
export const T0 = 1_800_000_000_000;

export const UID_A = 'uid-a-1';
export const UID_B = 'uid-b-1';

export function makeLobby(groupCount = 1): SessionDoc {
  return newSessionDoc({ sessionId: 'sess1', title: '테스트 수업', groupCount, durationSec: 240, now: T0 });
}

/** 1모둠 A, B가 입장하고 준비한 뒤 교사가 시작한 상태 */
export function makeStarted(groupId: GroupId = 'g1', groupCount = 1): SessionDoc {
  const doc = makeLobby(groupCount);
  joinSlot(doc, UID_A, groupId, 'A', T0);
  joinSlot(doc, UID_B, groupId, 'B', T0);
  setReady(doc, UID_A, 1, true);
  setReady(doc, UID_B, 1, true);
  startAll(doc, T0);
  return doc;
}

let requestCounter = 0;

/** 학생 행동을 보낸다. 화면이 최신 상태를 보고 있다고 가정한다. */
export function act(doc: SessionDoc, uid: string, action: StudentAction, now: number, requestId?: string) {
  const found = findMember(doc, uid);
  if (!found) throw new Error(`자리에 없는 학생: ${uid}`);
  return runStudentAction(
    doc,
    uid,
    {
      requestId: requestId ?? `req-${++requestCounter}`,
      expectedRevision: found.room.revision,
      expectedMission: found.room.currentMission ?? 'M1',
      membershipEpoch: found.epoch,
      action,
    },
    now,
  ).result;
}

/** 이 동작이 정해진 오류 코드로 거절되는지 확인한다 */
export function expectGameError(run: () => unknown, code: ErrorCode): void {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(GameError);
    expect((error as GameError).code).toBe(code);
    return;
  }
  throw new Error(`${code} 오류가 나야 하는데 통과했습니다`);
}

// ----- 1모둠 정답 풀이 (명세 11절 데이터) -----

export function solveM1(doc: SessionDoc, now: number): void {
  act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, now);
  act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, now);
  act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, now);
  act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '318' }, now);
}

export function solveM2(doc: SessionDoc, now: number): void {
  act(doc, UID_B, { type: 'OPEN_RECORD' }, now);
  act(doc, UID_A, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs: ['RIDE', 'SIT', 'RIDE', 'SIT'] } }, now);
  act(doc, UID_B, { type: 'SUBMIT_LOCK', pin: '742' }, now);
}

export function solveM3(doc: SessionDoc, now: number): void {
  act(doc, UID_A, { type: 'OPEN_MESSAGES' }, now);
  act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M3', recordId: 'B' } }, now);
  act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '293' }, now);
}

/** A가 PASS를 요청하고 B가 동의한다 */
export function passByStudents(doc: SessionDoc, now: number): void {
  const result = act(doc, UID_A, { type: 'REQUEST_PASS' }, now);
  expect(result.outcome).toBe('PASS_REQUESTED');
  const room = doc.rooms.g1!;
  act(doc, UID_B, { type: 'ACCEPT_PASS', passRequestId: room.passRequest!.id }, now);
}
