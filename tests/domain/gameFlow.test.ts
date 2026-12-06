// 게임 규칙 단위 테스트 (명세 20.1절 D-01 ~ D-40)
import { describe, expect, it } from 'vitest';
import { joinSlot, setReady } from '../../server/domain/membership';
import { runStudentAction } from '../../server/domain/studentAction';
import { applyTimeouts } from '../../server/domain/progress';
import { countKeys, countPasses } from '../../server/domain/rules';
import { assistLock, endSession, forcePass, revokeSlot, startAll } from '../../server/domain/teacherActions';
import {
  act,
  expectGameError,
  makeLobby,
  makeStarted,
  passByStudents,
  solveM1,
  solveM2,
  solveM3,
  T0,
  UID_A,
  UID_B,
} from '../helpers/game';

const room = (doc: ReturnType<typeof makeLobby>) => doc.rooms.g1!;

describe('시작 전', () => {
  it('D-01 빈 모둠은 열쇠 0, PASS 미사용, 대기, 미션 전부 미진입', () => {
    const r = room(makeLobby());
    expect(r.keys).toBe(0);
    expect(r.passUsed).toBe(false);
    expect(r.status).toBe('LOBBY');
    expect([r.missions.M1.status, r.missions.M2.status, r.missions.M3.status]).toEqual(['NOT_REACHED', 'NOT_REACHED', 'NOT_REACHED']);
  });

  it('D-02 한 역할만 준비하면 시작할 수 없다', () => {
    const doc = makeLobby();
    joinSlot(doc, UID_A, 'g1', 'A', T0);
    joinSlot(doc, UID_B, 'g1', 'B', T0);
    setReady(doc, UID_A, 1, true);
    expectGameError(() => startAll(doc, T0), 'NO_READY_GROUPS');
    expect(room(doc).status).toBe('LOBBY');
  });

  it('D-03 두 역할이 준비하면 M1 진행, 문제 단계, 마감 시각 설정', () => {
    const doc = makeStarted();
    expect(room(doc).currentMission).toBe('M1');
    expect(room(doc).missions.M1.status).toBe('IN_PROGRESS');
    expect(room(doc).phase).toBe('PUZZLE');
    expect(doc.deadlineAt).toBe(T0 + 240_000);
    expect(room(doc).deadlineAt).toBe(T0 + 240_000);
  });

  it('시작 전에 게임 행동을 보내면 NOT_READY', () => {
    const doc = makeLobby();
    joinSlot(doc, UID_A, 'g1', 'A', T0);
    expectGameError(() => act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0), 'NOT_READY');
  });
});

describe('MISSION 01', () => {
  it('D-04 같은 사물을 다시 눌러도 단서 수가 늘지 않고 상태도 바뀌지 않는다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0 + 1000);
    const revision = room(doc).revision;
    const again = act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0 + 2000);
    expect(again.outcome).toBe('ALREADY');
    expect(room(doc).missions.M1.discoveredObjects).toEqual(['bag']);
    expect(room(doc).revision).toBe(revision);
  });

  it('단서가 없는 사물은 NOTHING, 단서 사물은 FOUND', () => {
    const doc = makeStarted();
    expect(act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'clock' }, T0).outcome).toBe('NOTHING');
    expect(act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0).outcome).toBe('FOUND');
  });

  it('B는 사물을 조사할 수 없다', () => {
    const doc = makeStarted();
    expectGameError(() => act(doc, UID_B, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0), 'WRONG_ROLE');
  });

  it('D-05 단서 두 개를 다 찾기 전에는 B가 제출할 수 없다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    expectGameError(
      () => act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0),
      'GATE_CLOSED',
    );
  });

  it('D-06 순서를 거꾸로 하면 오답이고 열쇠는 그대로', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    const result = act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['soccer', 'park'] } }, T0);
    expect(result.outcome).toBe('WRONG');
    expect(result.message).toBe('친구에게 받은 두 단어와 순서를 다시 확인하세요.');
    expect(room(doc).keys).toBe(0);
    expect(room(doc).phase).toBe('PUZZLE');
  });

  it('D-07 정답이면 잠금 단계, 열쇠는 아직 0', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    const result = act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0);
    expect(result.outcome).toBe('CORRECT');
    expect(room(doc).phase).toBe('LOCK');
    expect(room(doc).keys).toBe(0);
  });

  it('후보에 없는 카드, 같은 카드 두 번, 카드 개수 틀림은 INVALID_INPUT', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    const submit = (tokens: string[]) => () =>
      act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: tokens as never } }, T0);
    expectGameError(submit(['riverside', 'soccer']), 'INVALID_INPUT');
    expectGameError(submit(['park', 'park']), 'INVALID_INPUT');
    expectGameError(submit(['park']), 'INVALID_INPUT');
    expect(room(doc).missions.M1.puzzleAttempts).toBe(0);
  });

  it('D-08 잠금은 A만 입력할 수 있다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0);
    expectGameError(() => act(doc, UID_B, { type: 'SUBMIT_LOCK', pin: '318' }, T0), 'WRONG_ROLE');
  });

  it('I-12 문제를 풀기 전에 비밀번호를 넣으면 GATE_CLOSED', () => {
    const doc = makeStarted();
    expectGameError(() => act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '318' }, T0), 'GATE_CLOSED');
  });

  it('D-09 올바른 비밀번호면 M1 해결, 열쇠 1, M2 시작', () => {
    const doc = makeStarted();
    solveM1(doc, T0 + 1000);
    expect(room(doc).missions.M1.status).toBe('SOLVED');
    expect(room(doc).keys).toBe(1);
    expect(room(doc).currentMission).toBe('M2');
    expect(room(doc).missions.M2.status).toBe('IN_PROGRESS');
    expect(room(doc).phase).toBe('PUZZLE');
  });

  it('비밀번호 오답이면 해결되지 않고, 1초 안에 다시 내면 COOLDOWN', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0);
    expect(act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '999' }, T0).outcome).toBe('WRONG');
    expectGameError(() => act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '318' }, T0 + 500), 'COOLDOWN');
    expect(room(doc).missions.M1.lockAttempts).toBe(1);
    expect(act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '318' }, T0 + 1000).outcome).toBe('SOLVED');
  });

  it('비밀번호는 숫자 세 자리만 받는다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0);
    expectGameError(() => act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '31' }, T0), 'INVALID_INPUT');
    expectGameError(() => act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '31a' }, T0), 'INVALID_INPUT');
  });
});

describe('같은 요청 다시 보내기', () => {
  it('D-10 / I-17 같은 requestId로 비밀번호를 다시 보내도 열쇠가 늘지 않는다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0);
    const envelope = {
      requestId: 'same-request',
      expectedRevision: room(doc).revision,
      expectedMission: 'M1' as const,
      membershipEpoch: 1,
      action: { type: 'SUBMIT_LOCK' as const, pin: '318' },
    };
    const first = runStudentAction(doc, UID_A, envelope, T0 + 100);
    const second = runStudentAction(doc, UID_A, envelope, T0 + 200);
    expect(first.result.outcome).toBe('SOLVED');
    expect(second.result).toEqual(first.result);
    expect(room(doc).keys).toBe(1);
  });

  it('D-36 같은 requestId에 다른 내용이면 REQUEST_ID_CONFLICT', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0, 'dup');
    expectGameError(() => act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0, 'dup'), 'REQUEST_ID_CONFLICT');
  });
});

describe('MISSION 02', () => {
  it('D-11 B가 기록을 펼치기 전에는 A가 제출할 수 없다', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    expectGameError(
      () => act(doc, UID_A, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs: ['RIDE', 'SIT', 'RIDE', 'SIT'] } }, T0),
      'GATE_CLOSED',
    );
  });

  it('D-12 동사가 3개나 5개면 INVALID_INPUT', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    act(doc, UID_B, { type: 'OPEN_RECORD' }, T0);
    expectGameError(() => act(doc, UID_A, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs: ['RIDE', 'SIT', 'RIDE'] } }, T0), 'INVALID_INPUT');
    expectGameError(
      () => act(doc, UID_A, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs: ['RIDE', 'SIT', 'RIDE', 'SIT', 'SIT'] } }, T0),
      'INVALID_INPUT',
    );
  });

  it('D-13 동사 하나가 틀리면 오답, 문제 단계 유지', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    act(doc, UID_B, { type: 'OPEN_RECORD' }, T0);
    const result = act(doc, UID_A, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs: ['RIDE', 'SIT', 'SIT', 'SIT'] } }, T0);
    expect(result.outcome).toBe('WRONG');
    expect(room(doc).phase).toBe('PUZZLE');
  });

  it('M2는 역할이 바뀐다: A는 기록을 펼칠 수 없고 B는 동사를 낼 수 없다', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    expectGameError(() => act(doc, UID_A, { type: 'OPEN_RECORD' }, T0), 'WRONG_ROLE');
    act(doc, UID_B, { type: 'OPEN_RECORD' }, T0);
    expectGameError(
      () => act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs: ['RIDE', 'SIT', 'RIDE', 'SIT'] } }, T0),
      'WRONG_ROLE',
    );
  });

  it('D-15 M1, M2를 모두 해결하면 바로 성공, M3는 미진입', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    solveM2(doc, T0 + 1000);
    expect(room(doc).status).toBe('SUCCESS');
    expect(room(doc).keys).toBe(2);
    expect(room(doc).missions.M3.status).toBe('NOT_REACHED');
    expect(room(doc).phase).toBe('TERMINAL');
    expect(room(doc).currentMission).toBeNull();
  });
});

describe('PASS', () => {
  it('D-22 요청만 하면 PASS가 소모되지 않는다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'REQUEST_PASS' }, T0);
    expect(room(doc).passUsed).toBe(false);
    expect(room(doc).passRequest?.requester).toBe('A');
  });

  it('D-23 자기 요청에 자기가 동의할 수 없다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'REQUEST_PASS' }, T0);
    const id = room(doc).passRequest!.id;
    expectGameError(() => act(doc, UID_A, { type: 'ACCEPT_PASS', passRequestId: id }, T0), 'FORBIDDEN');
  });

  it('D-24 상대가 동의하면 PASSED, 열쇠는 그대로', () => {
    const doc = makeStarted();
    passByStudents(doc, T0);
    expect(room(doc).missions.M1.status).toBe('PASSED');
    expect(room(doc).passUsed).toBe(true);
    expect(room(doc).keys).toBe(0);
    expect(room(doc).currentMission).toBe('M2');
  });

  it('D-25 거절, 취소, 시간 초과된 요청은 PASS를 쓰지 않는다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'REQUEST_PASS' }, T0);
    act(doc, UID_B, { type: 'DECLINE_PASS', passRequestId: room(doc).passRequest!.id }, T0);
    expect(room(doc).passRequest).toBeNull();

    act(doc, UID_B, { type: 'REQUEST_PASS' }, T0 + 100);
    act(doc, UID_B, { type: 'CANCEL_PASS', passRequestId: room(doc).passRequest!.id }, T0 + 100);
    expect(room(doc).passRequest).toBeNull();

    act(doc, UID_A, { type: 'REQUEST_PASS' }, T0 + 200);
    const id = room(doc).passRequest!.id;
    expectGameError(() => act(doc, UID_B, { type: 'ACCEPT_PASS', passRequestId: id }, T0 + 200 + 15_000), 'PASS_REQUEST_EXPIRED');
    expect(room(doc).passUsed).toBe(false);
  });

  it('시간이 지난 PASS 요청은 시간 정리 때 지워진다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'REQUEST_PASS' }, T0);
    applyTimeouts(doc, T0 + 15_000);
    expect(room(doc).passRequest).toBeNull();
  });

  it('동시에 요청하면 먼저 온 요청을 유지한다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'REQUEST_PASS' }, T0);
    const result = act(doc, UID_B, { type: 'REQUEST_PASS' }, T0);
    expect(result.outcome).toBe('PASS_PENDING');
    expect(room(doc).passRequest?.requester).toBe('A');
  });

  it('D-16 M1 PASS 후 M2 해결이면 M3 진행, 열쇠 1, PASS 사용', () => {
    const doc = makeStarted();
    passByStudents(doc, T0);
    solveM2(doc, T0 + 1000);
    expect(room(doc).status).toBe('ACTIVE');
    expect(room(doc).currentMission).toBe('M3');
    expect(room(doc).keys).toBe(1);
    expect(room(doc).passUsed).toBe(true);
  });

  it('D-17 M1 해결 후 M2 PASS면 M3 진행, 열쇠 1', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    passByStudents(doc, T0 + 1000);
    expect(room(doc).currentMission).toBe('M3');
    expect(room(doc).keys).toBe(1);
    expect(room(doc).missions.M2.status).toBe('PASSED');
  });

  it('D-18 M3에서는 PASS를 요청할 수 없다', () => {
    const doc = makeStarted();
    passByStudents(doc, T0);
    solveM2(doc, T0 + 1000);
    expectGameError(() => act(doc, UID_A, { type: 'REQUEST_PASS' }, T0 + 2000), 'PASS_ALREADY_USED');
  });

  it('D-33 두 번째 PASS는 거절되고 상태가 바뀌지 않는다', () => {
    const doc = makeStarted();
    passByStudents(doc, T0);
    const before = JSON.stringify(doc);
    expectGameError(() => act(doc, UID_A, { type: 'REQUEST_PASS' }, T0 + 100), 'PASS_ALREADY_USED');
    expectGameError(() => forcePass(doc, 'g1', 'time_management', T0 + 100), 'PASS_ALREADY_USED');
    expect(JSON.stringify(doc)).toBe(before);
  });

  it('D-39 미션이 넘어가면 남아 있던 PASS 요청은 사라진다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0);
    act(doc, UID_B, { type: 'REQUEST_PASS' }, T0);
    act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '318' }, T0);
    expect(room(doc).currentMission).toBe('M2');
    expect(room(doc).passRequest).toBeNull();
  });

  it('I-14 PASS 동의와 정답 완료가 겹치면 하나만 확정된다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0);
    act(doc, UID_B, { type: 'REQUEST_PASS' }, T0);
    const passId = room(doc).passRequest!.id;
    act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '318' }, T0);
    // 정답이 먼저 확정됐으므로 같은 화면에서 뒤늦게 누른 동의는 거절된다
    expectGameError(
      () => runStudentAction(doc, UID_A, { requestId: 'late-accept', expectedRevision: 0, expectedMission: 'M1', membershipEpoch: 1, action: { type: 'ACCEPT_PASS', passRequestId: passId } }, T0),
      'MISSION_MISMATCH',
    );
    expect(room(doc).keys).toBe(1);
    expect(room(doc).passUsed).toBe(false);
  });
});

describe('MISSION 03', () => {
  it('D-19 A가 메시지를 확인하기 전에는 B가 제출할 수 없다', () => {
    const doc = makeStarted();
    passByStudents(doc, T0);
    solveM2(doc, T0 + 1000);
    expectGameError(() => act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M3', recordId: 'B' } }, T0 + 2000), 'GATE_CLOSED');
  });

  it('D-20 오답 기록을 고르면 오답, 열쇠 유지', () => {
    const doc = makeStarted();
    passByStudents(doc, T0);
    solveM2(doc, T0 + 1000);
    act(doc, UID_A, { type: 'OPEN_MESSAGES' }, T0 + 2000);
    const result = act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M3', recordId: 'A' } }, T0 + 2000);
    expect(result.outcome).toBe('WRONG');
    expect(room(doc).keys).toBe(1);
  });

  it('D-21 정답 기록 후 올바른 비밀번호면 성공, 열쇠 2', () => {
    const doc = makeStarted();
    passByStudents(doc, T0);
    solveM2(doc, T0 + 1000);
    solveM3(doc, T0 + 2000);
    expect(room(doc).status).toBe('SUCCESS');
    expect(room(doc).keys).toBe(2);
  });
});

describe('시간', () => {
  it('D-26 마감 뒤에 낸 정답은 받지 않고 시간 종료로 확정된다', () => {
    const doc = makeStarted();
    const late = T0 + 240_000 + 1;
    applyTimeouts(doc, late);
    expect(room(doc).status).toBe('TIMEOUT');
    expectGameError(() => act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, late), 'TIME_EXPIRED');
    expect(room(doc).keys).toBe(0);
  });

  it('D-27 마감 시각과 정확히 같은 때부터 거절한다', () => {
    const doc = makeStarted();
    applyTimeouts(doc, T0 + 240_000 - 1);
    expect(room(doc).status).toBe('ACTIVE');
    applyTimeouts(doc, T0 + 240_000);
    expect(room(doc).status).toBe('TIMEOUT');
    expect(room(doc).endReason).toBe('TIMEOUT');
  });

  it('시간 종료 시 진행 중이던 미션은 미해결(IN_PROGRESS)로 남는다', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    applyTimeouts(doc, T0 + 240_000);
    expect(room(doc).missions.M1.status).toBe('SOLVED');
    expect(room(doc).missions.M2.status).toBe('IN_PROGRESS');
    expect(room(doc).keys).toBe(1);
  });

  it('시작 안 한 모둠도 마감이 지나면 시간 종료', () => {
    const doc = makeLobby(2);
    joinSlot(doc, UID_A, 'g1', 'A', T0);
    joinSlot(doc, UID_B, 'g1', 'B', T0);
    setReady(doc, UID_A, 1, true);
    setReady(doc, UID_B, 1, true);
    startAll(doc, T0);
    expect(doc.rooms.g2!.status).toBe('LOBBY');
    applyTimeouts(doc, T0 + 240_000);
    expect(doc.rooms.g2!.status).toBe('TIMEOUT');
  });
});

describe('끝난 뒤와 교사', () => {
  it('D-28 성공 이후에는 어떤 게임 행동도 GAME_TERMINAL', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    solveM2(doc, T0 + 1000);
    const before = JSON.stringify(doc);
    expectGameError(() => act(doc, UID_A, { type: 'REQUEST_PASS' }, T0 + 2000), 'GAME_TERMINAL');
    expect(JSON.stringify(doc)).toBe(before);
  });

  it('D-29 교사가 수업을 끝내도 이미 성공한 모둠은 성공 그대로', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    solveM2(doc, T0 + 1000);
    endSession(doc, T0 + 2000);
    expect(room(doc).status).toBe('SUCCESS');
    expect(doc.status).toBe('ENDED');
  });

  it('교사 종료 시 진행 중이던 모둠은 ENDED, 열쇠는 유지', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    endSession(doc, T0 + 2000);
    expect(room(doc).status).toBe('ENDED');
    expect(room(doc).endReason).toBe('TEACHER');
    expect(room(doc).keys).toBe(1);
  });

  it('D-30 문제를 풀기 전에는 교사도 잠금을 대신 열 수 없다', () => {
    const doc = makeStarted();
    expectGameError(() => assistLock(doc, 'g1', T0), 'GATE_CLOSED');
    expect(room(doc).keys).toBe(0);
  });

  it('D-31 문제를 푼 뒤 교사 잠금 보조는 해결 처리와 assisted 기록', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0);
    assistLock(doc, 'g1', T0 + 100);
    expect(room(doc).missions.M1.status).toBe('SOLVED');
    expect(room(doc).missions.M1.assisted).toBe(true);
    expect(room(doc).keys).toBe(1);
  });

  it('교사 강제 PASS는 이유를 남기고 한도를 같이 쓴다', () => {
    const doc = makeStarted();
    forcePass(doc, 'g1', 'technical_issue', T0);
    expect(room(doc).missions.M1.passedBy).toBe('TEACHER');
    expect(room(doc).missions.M1.passReason).toBe('technical_issue');
    expectGameError(() => act(doc, UID_A, { type: 'REQUEST_PASS' }, T0), 'PASS_ALREADY_USED');
  });

  it('D-32 자리를 회수하면 예전 번호표로 보낸 요청은 거절된다', () => {
    const doc = makeStarted();
    revokeSlot(doc, 'g1', 'A');
    expectGameError(
      () => runStudentAction(doc, UID_A, { requestId: 'x', expectedRevision: 0, expectedMission: 'M1', membershipEpoch: 1, action: { type: 'DISCOVER_OBJECT', objectId: 'bag' } }, T0),
      'FORBIDDEN',
    );
    // 회수할 때 번호표 1 → 2, 새 기기가 들어올 때 2 → 3. 진행 상황은 그대로다.
    const joined = joinSlot(doc, 'uid-a-new', 'g1', 'A', T0);
    expect(joined.epoch).toBe(3);
    expect(room(doc).currentMission).toBe('M1');
    expect(act(doc, 'uid-a-new', { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0).outcome).toBe('FOUND');
  });
});

describe('힌트', () => {
  it('D-37 오답 뒤 2초 안에 다시 내면 COOLDOWN, 오답 횟수는 그대로', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['soccer', 'park'] } }, T0);
    expectGameError(
      () => act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0 + 1999),
      'COOLDOWN',
    );
    expect(room(doc).missions.M1.puzzleAttempts).toBe(1);
  });

  it('D-38 두 번 틀린 뒤에만 힌트를 열 수 있고, 열쇠에는 영향이 없다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['soccer', 'park'] } }, T0);
    expectGameError(() => act(doc, UID_B, { type: 'USE_HINT', target: 'puzzle' }, T0 + 100), 'GATE_CLOSED');
    const second = act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['library', 'soccer'] } }, T0 + 2000);
    expect(second.message).toBe('去 다음에는 어디에 가는지, 그다음 무엇을 하는지 말해요.');
    const hint = act(doc, UID_B, { type: 'USE_HINT', target: 'puzzle' }, T0 + 2100);
    expect(hint.outcome).toBe('HINT_SHOWN');
    expect(room(doc).missions.M1.puzzleHintUsed).toBe(true);
    expect(room(doc).keys).toBe(0);
  });
});

describe('불변식', () => {
  it('D-34 모든 경로에서 열쇠 수 = 해결 수, PASS 사용 = PASS 수 1', () => {
    const paths = [
      (d: ReturnType<typeof makeStarted>) => { solveM1(d, T0); solveM2(d, T0 + 1000); },
      (d: ReturnType<typeof makeStarted>) => { solveM1(d, T0); passByStudents(d, T0 + 1000); solveM3(d, T0 + 2000); },
      (d: ReturnType<typeof makeStarted>) => { passByStudents(d, T0); solveM2(d, T0 + 1000); solveM3(d, T0 + 2000); },
    ];
    for (const run of paths) {
      const doc = makeStarted();
      run(doc);
      const r = room(doc);
      expect(r.status).toBe('SUCCESS');
      expect(r.keys).toBe(countKeys(r));
      expect(r.keys).toBe(2);
      expect(r.passUsed).toBe(countPasses(r) === 1);
    }
  });

  it('D-35 다른 미션의 비밀번호와 같은 숫자를 넣어도 미션과 단계가 안 맞으면 거절', () => {
    // 1모둠 M3 정답 293은 2모둠 M2 비밀번호와 같다. 1모둠 M1 잠금에는 통하지 않아야 한다.
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0);
    expect(act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '293' }, T0).outcome).toBe('WRONG');
  });

  it('화면이 보던 미션과 다르면 MISSION_MISMATCH', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    expectGameError(
      () => runStudentAction(doc, UID_A, { requestId: 'old', expectedRevision: 0, expectedMission: 'M1', membershipEpoch: 1, action: { type: 'DISCOVER_OBJECT', objectId: 'clock' } }, T0),
      'MISSION_MISMATCH',
    );
  });
});
