import { describe, expect, it, vi } from 'vitest';
import type { SessionAnalytics } from '../../shared/sessionAnalytics';
import { OperationalError } from '../../server/domain/errors';
import { buildSessionAnalytics } from '../../server/views/sessionAnalytics';
import { eventCsv, groupCsv } from '../../src/features/teacher/activityExport';
import { makeStarted, T0 } from '../helpers/game';
import { createSession, createTestServer, newRequestId, studentClient, teacherLogin } from '../helpers/server';

describe('교사용 활동 및 장애 분석', () => {
  it('같은 기기의 복귀를 중복 집계하지 않고, 오답과 탈출을 식별자 없이 내보낸다', async () => {
    const server = createTestServer({ startAt: T0 });
    const teacher = await teacherLogin(server);
    const sessionId = await createSession(server, teacher);
    const a = studentClient(server, 'device-a', sessionId);
    const b = studentClient(server, 'device-b', sessionId);
    const request = { op: 'analytics', sessionId };
    expect((await server.teacher(null, request)).status).toBe(401);
    expect((await server.teacher(a.token, request)).status).toBe(401);

    await a.join('g1', 'A');
    await a.join('g1', 'A');
    await b.join('g1', 'B');
    server.advance(1200);
    await server.student(a.token, { op: 'leave', sessionId, membershipEpoch: 1, requestId: newRequestId() });
    await a.join('g1', 'A');
    await server.teacher(teacher, { op: 'revokeSlot', sessionId, groupId: 'g1', role: 'B', requestId: newRequestId() });
    await b.join('g1', 'B');
    await a.ready();
    await b.ready();
    await server.teacher(teacher, { op: 'startAll', sessionId, requestId: newRequestId() });
    await a.act({ type: 'DISCOVER_OBJECT', objectId: 'bag' });
    await a.act({ type: 'DISCOVER_OBJECT', objectId: 'plant' });
    const wrongId = newRequestId();
    const wrong = { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['library', 'soccer'] } } as const;
    const action = { ...wrong, answer: { ...wrong.answer, tokens: [...wrong.answer.tokens] } };
    await b.act(action, wrongId);
    await b.act(action, wrongId);
    server.advance(2400);
    await b.act({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } });
    await a.act({ type: 'SUBMIT_LOCK', pin: '111' });
    server.advance(1100);
    await a.act({ type: 'SUBMIT_LOCK', pin: '318' });
    await b.act({ type: 'OPEN_RECORD' });
    await a.act({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs: ['RIDE', 'SIT', 'SIT'] } });
    await b.act({ type: 'SUBMIT_LOCK', pin: '742' });

    const result = await server.teacher<SessionAnalytics>(teacher, request);
    if (!result.body.ok) throw new Error(result.body.error.code);
    const analysis = result.body.data;
    expect(analysis).toMatchObject({ joinedDevices: 2, joinedDevicesPartial: false, onlineDevices: 2, eventsPartial: false });
    expect(analysis.groups[0]).toMatchObject({ status: 'SUCCESS', joins: { A: 2, B: 2 }, keys: 2, escapeSec: 3 });
    expect(analysis.events.filter((event) => event.kind === 'JOIN')).toHaveLength(4);
    expect(analysis.events.filter((event) => event.outcome === 'WRONG').map((event) => event.reason)).toEqual(['PUZZLE_MISMATCH', 'PIN_MISMATCH']);
    expect(analysis.events).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'LEAVE', role: 'A', elapsedSec: 1.2 }),
      expect.objectContaining({ kind: 'REVOKE', role: 'B' }),
      expect.objectContaining({ kind: 'ESCAPE', reason: 'TWO_KEYS_COLLECTED', mission: 'M2' }),
    ]));
    const exportContent = JSON.stringify(analysis) + groupCsv(analysis) + eventCsv(analysis);
    for (const privateValue of [sessionId, teacher, a.token, b.token, wrongId, 'soccer', 'library', 'deviceKeys', '"pin"']) {
      expect(exportContent).not.toContain(privateValue);
    }
    expect(groupCsv(analysis)).toContain('M1 암호 오답');
    expect(eventCsv(analysis)).toContain('PIN_MISMATCH');
  });

  it('기존 세션의 추정치는 표시하고 Redis 오류 로그에는 인증정보를 남기지 않는다', async () => {
    const olderDoc = makeStarted();
    delete olderDoc.participation;
    delete olderDoc.rooms.g1!.entryEvents;
    expect(buildSessionAnalytics(olderDoc)).toMatchObject({ joinedDevices: 2, joinedDevicesPartial: true, eventsPartial: true });

    const server = createTestServer();
    const token = await teacherLogin(server);
    const sessionId = await createSession(server, token);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const get = vi.spyOn(server.store, 'get').mockRejectedValue(new OperationalError('REDIS_READ_FAILED'));
    try {
      const failed = await server.teacher(token, { op: 'analytics', sessionId });
      expect(failed.status).toBe(500);
      if (failed.body.ok) throw new Error('Redis failure was not returned');
      const line = String(log.mock.calls[0][0]);
      expect(JSON.parse(line)).toMatchObject({
        event: 'escape_room_request_failure', route: 'teacher', operation: 'analytics',
        reason: 'REDIS_READ_FAILED', traceId: failed.body.error.traceId,
      });
      expect(line).not.toContain(sessionId);
      expect(line).not.toContain(token);
    } finally {
      log.mockRestore();
      get.mockRestore();
    }
  });

  it('시간 종료를 제한 시간 사유로 기록한다', async () => {
    const server = createTestServer({ startAt: T0 });
    const teacher = await teacherLogin(server);
    const sessionId = await createSession(server, teacher);
    const a = studentClient(server, 'timeout-a', sessionId);
    const b = studentClient(server, 'timeout-b', sessionId);
    await a.join('g1', 'A');
    await b.join('g1', 'B');
    await a.ready();
    await b.ready();
    await server.teacher(teacher, { op: 'startAll', sessionId, requestId: newRequestId() });
    server.advance(301_000);
    const result = await server.teacher<SessionAnalytics>(teacher, { op: 'analytics', sessionId });
    if (!result.body.ok) throw new Error(result.body.error.code);
    expect(result.body.data.events).toContainEqual({ kind: 'TIMEOUT', groupId: 'g1', mission: 'M1', elapsedSec: 300, reason: 'TIME_LIMIT_REACHED' });
  });
});
