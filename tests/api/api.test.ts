// 서버 요청 통합 테스트 (명세 20.2절 I-xx). 실제 라우터와 처리기를 메모리 저장소로 실행한다.
import { describe, expect, it } from 'vitest';
import type { StudentState, TeacherSessionView } from '../../shared/views';
import {
  createSession,
  createTestServer,
  newRequestId,
  studentClient,
  studentToken,
  teacherLogin,
  type TestServer,
} from '../helpers/server';

async function startedGroup(server: TestServer, groupId = 'g1', groupCount = 1, durationSec?: number) {
  const teacherToken = await teacherLogin(server);
  const sessionId = await createSession(server, teacherToken, groupCount, durationSec);
  const a = studentClient(server, `${groupId}-a`, sessionId);
  const b = studentClient(server, `${groupId}-b`, sessionId);
  await a.join(groupId, 'A');
  await b.join(groupId, 'B');
  await a.ready();
  await b.ready();
  const start = await server.teacher(teacherToken, { op: 'startAll', sessionId, requestId: newRequestId() });
  expect(start.body.ok).toBe(true);
  return { teacherToken, sessionId, a, b };
}

describe('인증', () => {
  it('학생 토큰이 없으면 401 AUTH_REQUIRED', async () => {
    const server = createTestServer();
    const r = await server.student(null, { op: 'entry', sessionId: 'abcdefghijkl' });
    expect(r.status).toBe(401);
    expect(r.body.ok).toBe(false);
  });

  it('교사 비밀번호가 틀리면 거절, 맞으면 토큰 발급', async () => {
    const server = createTestServer();
    const wrong = await server.teacher(null, { op: 'login', password: 'wrong' });
    expect(wrong.status).toBe(401);
    expect(await teacherLogin(server)).toMatch(/^\d{13}\./);
  });

  it('교사 토큰 없이, 또는 위조 토큰으로는 교사 기능을 쓸 수 없다 (I-08, I-26)', async () => {
    const server = createTestServer();
    expect((await server.teacher(null, { op: 'listSessions' })).status).toBe(401);
    const token = await teacherLogin(server);
    const forged = token.slice(0, -2) + (token.endsWith('AA') ? 'BB' : 'AA');
    expect((await server.teacher(forged, { op: 'listSessions' })).status).toBe(401);
    // 학생 토큰으로 교사 기능 호출
    expect((await server.teacher(studentToken('x'), { op: 'listSessions' })).status).toBe(401);
  });

  it('교사 토큰은 12시간 뒤 만료된다', async () => {
    const server = createTestServer();
    const token = await teacherLogin(server);
    server.advance(12 * 60 * 60 * 1000);
    expect((await server.teacher(token, { op: 'listSessions' })).status).toBe(401);
  });
});

describe('요청 형식 검사 (I-23, I-30)', () => {
  it('JSON이 아니거나 모르는 칸이 있으면 400이고 상태는 그대로', async () => {
    const server = createTestServer();
    const token = studentToken('x');
    expect((await server.student(token, null, '{not json')).status).toBe(400);
    expect((await server.student(token, { op: 'entry', sessionId: 'abcdefghijkl', extra: 1 })).status).toBe(400);
    expect((await server.student(token, { op: 'hack', sessionId: 'abcdefghijkl' })).status).toBe(400);
    expect((await server.student(token, { op: 'entry', sessionId: '../../etc' })).status).toBe(400);
    expect((await server.student(token, { op: 'entry', sessionId: '<script>x</s' })).status).toBe(400);
  });

  it('너무 큰 요청은 거절', async () => {
    const server = createTestServer();
    const big = JSON.stringify({ op: 'entry', sessionId: 'abcdefghijkl', pad: 'x'.repeat(20_000) });
    expect((await server.student(studentToken('x'), null, big)).status).toBe(400);
  });

  it('행동 안에 모르는 칸이 있으면 거절', async () => {
    const server = createTestServer();
    const { sessionId, a } = await startedGroup(server);
    const r = await server.student(a.token, {
      op: 'action',
      sessionId,
      envelope: { requestId: newRequestId(), expectedRevision: 0, expectedMission: 'M1', membershipEpoch: 1, action: { type: 'OPEN_RECORD', keys: 2 } },
    });
    expect(r.status).toBe(400);
  });

  it('없는 수업은 404', async () => {
    const server = createTestServer();
    const r = await server.student(studentToken('x'), { op: 'entry', sessionId: 'abcdefghijkl' });
    expect(r.status).toBe(404);
  });
});

describe('입장 경쟁 (I-01 ~ I-03)', () => {
  it('I-01 두 학생이 같은 자리에 동시에 들어오면 한 명만 성공', async () => {
    const server = createTestServer({ slow: true });
    const teacherToken = await teacherLogin(server);
    const sessionId = await createSession(server, teacherToken, 2);
    const results = await Promise.all(
      ['p1', 'p2', 'p3', 'p4'].map((name) => studentClient(server, name, sessionId).join('g1', 'A')),
    );
    expect(results.filter((r) => r.body.ok).length).toBe(1);
    expect(results.filter((r) => !r.body.ok && r.body.error.code === 'SLOT_TAKEN').length).toBe(3);
  });

  it('I-02, I-03 한 학생이 여러 자리에 동시에 들어오려 하면 한 자리만 차지한다', async () => {
    const server = createTestServer({ slow: true });
    const teacherToken = await teacherLogin(server);
    const sessionId = await createSession(server, teacherToken, 3);
    const me = studentClient(server, 'same', sessionId);
    const results = await Promise.all([me.join('g1', 'A'), me.join('g1', 'B'), me.join('g2', 'A'), me.join('g3', 'B')]);
    expect(results.every((r) => r.body.ok)).toBe(true);
    const teacher = await server.teacher<TeacherSessionView>(teacherToken, { op: 'state', sessionId });
    if (!teacher.body.ok) throw new Error();
    const taken = teacher.body.data.rooms.flatMap((room) => [room.slots.A.joined, room.slots.B.joined]).filter(Boolean);
    expect(taken.length).toBe(1);
  });
});

describe('게임 전체 흐름 (E-01 ~ E-06을 서버 수준에서)', () => {
  it('두 기기로 M1, M2를 풀어 성공하고, 잠금 쪽 화면에는 비밀번호가 한 번도 가지 않는다', async () => {
    const server = createTestServer();
    const { a, b } = await startedGroup(server);
    const seenByA: StudentState[] = [];
    const seenByB: StudentState[] = [];
    const snap = async () => {
      seenByA.push(await a.state());
      seenByB.push(await b.state());
    };

    await snap();
    expect(seenByA.at(-1)?.view?.screen).toBe('M1_EXPLORE');
    expect(seenByB.at(-1)?.view?.screen).toBe('M1_BUILD');

    await a.act({ type: 'DISCOVER_OBJECT', objectId: 'bag' });
    await a.act({ type: 'DISCOVER_OBJECT', objectId: 'plant' });
    const correct = await b.act({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } });
    expect(correct.body.ok && correct.body.data.outcome).toBe('CORRECT');
    // 응답 본문에는 비밀번호가 없다 (명세 15.3절)
    expect(JSON.stringify(correct.body)).not.toContain('318');
    await snap();
    expect(seenByB.at(-1)?.view).toMatchObject({ screen: 'RELAY', code: '318' });
    expect(seenByA.at(-1)?.view?.screen).toBe('LOCK');

    await a.act({ type: 'SUBMIT_LOCK', pin: '318' });
    await snap();
    expect(seenByA.at(-1)?.room?.keys).toBe(1);
    expect(seenByA.at(-1)?.view?.screen).toBe('M2_PANEL');
    expect(seenByB.at(-1)?.view?.screen).toBe('M2_RECORD');

    await b.act({ type: 'OPEN_RECORD' });
    await a.act({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs: ['RIDE', 'SIT', 'SIT'] } });
    await snap();
    expect(seenByA.at(-1)?.view).toMatchObject({ screen: 'RELAY', code: '742' });
    await b.act({ type: 'SUBMIT_LOCK', pin: '742' });
    await snap();

    expect(seenByA.at(-1)?.room?.status).toBe('SUCCESS');
    expect(seenByB.at(-1)?.view?.screen).toBe('RESULT');

    // 잠금 역할이었던 때의 화면에는 해당 비밀번호가 없어야 한다
    for (const state of seenByA) {
      if (state.room?.mission === 'M1') expect(JSON.stringify(state)).not.toContain('"318"');
    }
    for (const state of seenByB) {
      if (state.room?.mission === 'M2') expect(JSON.stringify(state)).not.toContain('"742"');
    }
  });

  it('I-13 같은 비밀번호를 두 번 동시에 보내도 열쇠는 하나만 늘어난다', async () => {
    const server = createTestServer({ slow: true });
    const { a, b } = await startedGroup(server);
    await a.act({ type: 'DISCOVER_OBJECT', objectId: 'bag' });
    await a.act({ type: 'DISCOVER_OBJECT', objectId: 'plant' });
    await b.act({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } });
    const results = await Promise.all([a.act({ type: 'SUBMIT_LOCK', pin: '318' }), a.act({ type: 'SUBMIT_LOCK', pin: '318' })]);
    expect(results.filter((r) => r.body.ok).length).toBeGreaterThanOrEqual(1);
    expect((await a.state()).room?.keys).toBe(1);
  });

  it('I-17 응답을 못 받아 같은 requestId로 다시 보내면 같은 결과, 중복 없음', async () => {
    const server = createTestServer();
    const { a, b } = await startedGroup(server);
    await a.act({ type: 'DISCOVER_OBJECT', objectId: 'bag' });
    await a.act({ type: 'DISCOVER_OBJECT', objectId: 'plant' });
    await b.act({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } });
    // 실제 기기처럼 처음 만든 요청을 글자 하나 바꾸지 않고 두 번 보낸다
    const before = await a.state();
    const body = {
      op: 'action',
      sessionId: before.sessionId,
      envelope: {
        requestId: 'retry-same-id',
        expectedRevision: before.room!.revision,
        expectedMission: 'M1',
        membershipEpoch: 1,
        action: { type: 'SUBMIT_LOCK', pin: '318' },
      },
    };
    const first = await server.student<{ outcome: string }>(a.token, body);
    const second = await server.student<{ outcome: string }>(a.token, body);
    expect(first.body.ok && first.body.data.outcome).toBe('SOLVED');
    expect(second.body.ok && second.body.data.outcome).toBe('SOLVED');
    expect((await a.state()).room?.keys).toBe(1);
  });

  it('PASS 요청과 동의가 두 기기 사이에서 동작한다', async () => {
    const server = createTestServer();
    const { a, b } = await startedGroup(server);
    await a.act({ type: 'REQUEST_PASS' });
    const bState = await b.state();
    expect(bState.room?.passRequest?.requester).toBe('A');
    await b.act({ type: 'ACCEPT_PASS', passRequestId: bState.room!.passRequest!.id });
    const after = await a.state();
    expect(after.room?.passUsed).toBe(true);
    expect(after.room?.mission).toBe('M2');
    expect(after.room?.progress.M1).toBe('PASSED');
  });

  it('3모둠은 기록 A와 B 중 B를 골라 마지막 열쇠를 얻는다', async () => {
    const server = createTestServer();
    const { a, b } = await startedGroup(server, 'g3', 3);
    await a.act({ type: 'REQUEST_PASS' });
    const passId = (await b.state()).room!.passRequest!.id;
    await b.act({ type: 'ACCEPT_PASS', passRequestId: passId });

    await b.act({ type: 'OPEN_RECORD' });
    await a.act({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs: ['RIDE', 'SIT', 'SIT'] } });
    await b.act({ type: 'SUBMIT_LOCK', pin: '457' });

    await a.act({ type: 'OPEN_MESSAGES' });
    const ledger = (await b.state()).view;
    expect(ledger?.screen).toBe('M3_LEDGER');
    if (ledger?.screen !== 'M3_LEDGER') throw new Error('비밀 약속 장부가 열리지 않았어요.');
    expect(ledger.records.map((record) => record.id)).toEqual(['A', 'B']);
    const answer = await b.act({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M3', recordId: 'B' } });
    expect(answer.body.ok && answer.body.data.outcome).toBe('CORRECT');
    await a.act({ type: 'SUBMIT_LOCK', pin: '397' });
    expect((await b.state()).room?.status).toBe('SUCCESS');
  });
});

describe('시간과 유효기간', () => {
  it('새 수업은 5분부터 10분까지 1분 단위로만 만들 수 있다', async () => {
    const server = createTestServer();
    const token = await teacherLogin(server);
    const create = (durationSec: number) => server.teacher(token, {
      op: 'createSession', title: '시간 선택', groupCount: 1, durationSec, requestId: newRequestId(),
    });
    for (const seconds of [300, 360, 420, 480, 540, 600]) {
      expect((await create(seconds)).body.ok).toBe(true);
    }
    for (const seconds of [240, 330, 660]) {
      expect((await create(seconds)).status).toBe(400);
    }
  });

  it('마감이 지나면 상태 조회만으로도 시간 종료가 확정되고, 이후 제출은 거절된다 (E-25)', async () => {
    const server = createTestServer();
    const { a, b } = await startedGroup(server, 'g1', 1, 600);
    const deadline = server.now() + 600_000;
    expect((await a.state()).room?.deadlineAt).toBe(deadline);
    expect((await b.state()).room?.deadlineAt).toBe(deadline);
    server.advance(599_999);
    expect((await a.state()).room?.status).toBe('ACTIVE');
    server.advance(1);
    const state = await a.state();
    expect(state.room?.status).toBe('TIMEOUT');
    expect(state.view?.screen).toBe('RESULT');
    const r = await a.act({ type: 'DISCOVER_OBJECT', objectId: 'bag' });
    expect(r.body.ok).toBe(false);
    if (!r.body.ok) expect(r.body.error.code).toBe('TIME_EXPIRED');
  });

  it('24시간이 지난 수업 링크는 SESSION_EXPIRED', async () => {
    const server = createTestServer();
    const teacherToken = await teacherLogin(server);
    const sessionId = await createSession(server, teacherToken);
    server.advance(24 * 60 * 60 * 1000);
    const r = await server.student(studentToken('late'), { op: 'entry', sessionId });
    expect(r.status).toBe(410);
  });
});

describe('접속 표시', () => {
  it('상태를 가져간 기기는 접속 중, 10초 넘게 신호가 없으면 끊김', async () => {
    const server = createTestServer();
    const { a, b, teacherToken, sessionId } = await startedGroup(server);
    await a.state();
    await b.state();
    let teacher = await server.teacher<TeacherSessionView>(teacherToken, { op: 'state', sessionId });
    if (!teacher.body.ok) throw new Error();
    expect(teacher.body.data.rooms[0].slots.A.online).toBe(true);

    server.advance(9_000);
    await a.state();
    server.advance(2_000);
    teacher = await server.teacher<TeacherSessionView>(teacherToken, { op: 'state', sessionId });
    if (!teacher.body.ok) throw new Error();
    expect(teacher.body.data.rooms[0].slots.A.online).toBe(true);
    expect(teacher.body.data.rooms[0].slots.B.online).toBe(false);
  });
});

describe('교사 조작', () => {
  it('자리 회수 뒤 예전 기기 요청은 거절되고, 새 기기가 이어서 진행한다 (I-19, E-12)', async () => {
    const server = createTestServer();
    const { a, teacherToken, sessionId } = await startedGroup(server);
    await a.act({ type: 'DISCOVER_OBJECT', objectId: 'bag' });
    await server.teacher(teacherToken, { op: 'revokeSlot', sessionId, groupId: 'g1', role: 'A', requestId: newRequestId() });

    const old = await a.state();
    expect(old.me).toBeNull();
    expect(old.view).toBeNull();

    const replacement = studentClient(server, 'new-device', sessionId);
    const joined = await replacement.join('g1', 'A');
    expect(joined.body.ok).toBe(true);
    const state = await replacement.state();
    expect(state.view?.screen).toBe('M1_EXPLORE');
    if (state.view?.screen === 'M1_EXPLORE') expect(state.view.cluesFound).toBe(1);
  });

  it('수업을 끝내야 삭제할 수 있고, 삭제하면 학생 요청은 404', async () => {
    const server = createTestServer();
    const { a, teacherToken, sessionId } = await startedGroup(server);
    const tooEarly = await server.teacher(teacherToken, { op: 'deleteSession', sessionId, confirm: true, requestId: newRequestId() });
    expect(tooEarly.body.ok).toBe(false);
    await server.teacher(teacherToken, { op: 'endSession', sessionId, requestId: newRequestId() });
    expect((await a.state()).room?.status).toBe('ENDED');
    const deleted = await server.teacher(teacherToken, { op: 'deleteSession', sessionId, confirm: true, requestId: newRequestId() });
    expect(deleted.body.ok).toBe(true);
    const r = await server.student(a.token, { op: 'state', sessionId });
    expect(r.status).toBe(404);
  });

  it('수업 목록에 만든 수업이 보이고 삭제하면 사라진다', async () => {
    const server = createTestServer();
    const token = await teacherLogin(server);
    const sessionId = await createSession(server, token);
    let list = await server.teacher<{ sessionId: string }[]>(token, { op: 'listSessions' });
    expect(list.body.ok && list.body.data.map((s) => s.sessionId)).toContain(sessionId);
    await server.teacher(token, { op: 'endSession', sessionId, requestId: newRequestId() });
    await server.teacher(token, { op: 'deleteSession', sessionId, confirm: true, requestId: newRequestId() });
    list = await server.teacher<{ sessionId: string }[]>(token, { op: 'listSessions' });
    expect(list.body.ok && list.body.data.map((s) => s.sessionId)).not.toContain(sessionId);
  });
});

describe('5모둠 동시 진행 (I-24)', () => {
  it('다섯 모둠이 동시에 풀어도 서로 상태가 섞이지 않는다', async () => {
    const server = createTestServer({ slow: true });
    const teacherToken = await teacherLogin(server);
    const sessionId = await createSession(server, teacherToken, 5);
    const answers = {
      g1: { clues: ['bag', 'plant'], tokens: ['park', 'soccer'], code: '318' },
      g2: { clues: ['clock', 'bag'], tokens: ['library', 'borrow'], code: '506' },
      g3: { clues: ['plant', 'clock'], tokens: ['riverside', 'play'], code: '861' },
      g4: { clues: ['bag', 'clock'], tokens: ['park', 'soccer'], code: '234' },
      g5: { clues: ['plant', 'bag'], tokens: ['library', 'borrow'], code: '679' },
    } as const;
    const groups = Object.keys(answers) as (keyof typeof answers)[];
    const clients = groups.map((g) => ({ g, a: studentClient(server, `${g}a`, sessionId), b: studentClient(server, `${g}b`, sessionId) }));
    await Promise.all(clients.map(async ({ g, a, b }) => {
      await a.join(g, 'A');
      await b.join(g, 'B');
      await a.ready();
      await b.ready();
    }));
    await server.teacher(teacherToken, { op: 'startAll', sessionId, requestId: newRequestId() });

    await Promise.all(clients.map(async ({ g, a, b }) => {
      const ans = answers[g];
      for (const objectId of ans.clues) await a.act({ type: 'DISCOVER_OBJECT', objectId });
      const r = await b.act({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: [...ans.tokens] } });
      expect(r.body.ok && r.body.data.outcome).toBe('CORRECT');
      const lock = await a.act({ type: 'SUBMIT_LOCK', pin: ans.code });
      expect(lock.body.ok && lock.body.data.outcome).toBe('SOLVED');
    }));

    const teacher = await server.teacher<TeacherSessionView>(teacherToken, { op: 'state', sessionId });
    if (!teacher.body.ok) throw new Error();
    expect(teacher.body.data.rooms.map((r) => [r.groupId, r.keys, r.mission])).toEqual(groups.map((g) => [g, 1, 'M2']));
  });
});
