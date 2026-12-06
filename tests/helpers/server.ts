// 테스트용 가짜 서버: 실제 라우터를 메모리 저장소와 조절 가능한 시계로 실행한다.
import type { ApiResponse, StudentAction } from '../../shared/api';
import { GAME_RULES } from '../../shared/constants';
import type { StudentState } from '../../shared/views';
import type { KeyValueStore } from '../../server/db/keyValueStore';
import { MemoryStore } from '../../server/db/memoryStore';
import type { RepoDeps } from '../../server/db/sessionRepository';
import { handleStudentRequest } from '../../server/http/studentRouter';
import { handleTeacherRequest } from '../../server/http/teacherRouter';
import { DEV_DEFAULT_PASSWORD } from '../../server/auth/teacherAuth';

/** 읽기와 쓰기 사이에 무작위로 잠깐 멈춰서, 동시 요청이 서로 끼어드는 상황을 만든다 */
export class SlowStore implements KeyValueStore {
  constructor(private readonly inner: KeyValueStore) {}
  private pause() {
    return new Promise((resolve) => setTimeout(resolve, Math.random() * 8));
  }
  async get(key: string) { await this.pause(); return this.inner.get(key); }
  async mget(keys: string[]) { await this.pause(); return this.inner.mget(keys); }
  async set(key: string, value: string, ttl: number) { await this.pause(); return this.inner.set(key, value, ttl); }
  async del(key: string) { await this.pause(); return this.inner.del(key); }
  async setIfUnchanged(key: string, expected: string | null, value: string, ttl: number) {
    await this.pause();
    return this.inner.setIfUnchanged(key, expected, value, ttl);
  }
}

export function createTestServer(options: { slow?: boolean; startAt?: number } = {}) {
  const memory = new MemoryStore();
  const store: KeyValueStore = options.slow ? new SlowStore(memory) : memory;
  let now = options.startAt ?? Date.now();
  const deps: RepoDeps = { store, clock: () => now };

  async function call<T>(path: 'student' | 'teacher', token: string | null, body: unknown, raw?: string) {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (token) headers.authorization = `Bearer ${token}`;
    const request = new Request(`http://test/api/${path}`, { method: 'POST', headers, body: raw ?? JSON.stringify(body) });
    const handler = path === 'student' ? handleStudentRequest : handleTeacherRequest;
    const response = await handler(request, () => deps);
    return { status: response.status, body: (await response.json()) as ApiResponse<T> };
  }

  return {
    store,
    deps,
    advance(ms: number) { now += ms; },
    now: () => now,
    student: <T = unknown>(token: string | null, body: unknown, raw?: string) => call<T>('student', token, body, raw),
    teacher: <T = unknown>(token: string | null, body: unknown) => call<T>('teacher', token, body),
  };
}

export type TestServer = ReturnType<typeof createTestServer>;

let idCounter = 0;
export const newRequestId = () => `test-req-${++idCounter}-${Math.random().toString(36).slice(2, 8)}`;

/** 학생 기기 토큰 (20자 이상) */
export const studentToken = (name: string) => `device-token-${name}-0000000000`;

export async function teacherLogin(server: TestServer): Promise<string> {
  const result = await server.teacher<{ token: string }>(null, { op: 'login', password: DEV_DEFAULT_PASSWORD });
  if (!result.body.ok) throw new Error('교사 로그인 실패');
  return result.body.data.token;
}

export async function createSession(server: TestServer, teacherToken: string, groupCount = 1, durationSec: number = GAME_RULES.defaultDurationSec): Promise<string> {
  const result = await server.teacher<{ sessionId: string }>(teacherToken, {
    op: 'createSession',
    title: '테스트 수업',
    groupCount,
    durationSec,
    requestId: newRequestId(),
  });
  if (!result.body.ok) throw new Error(`수업 생성 실패: ${JSON.stringify(result.body)}`);
  return result.body.data.sessionId;
}

/** 학생 한 명을 흉내 내는 도우미 */
export function studentClient(server: TestServer, name: string, sessionId: string) {
  const token = studentToken(name);
  let epoch = 1;

  const client = {
    token,
    async join(groupId: string, role: 'A' | 'B') {
      const r = await server.student<{ epoch: number }>(token, { op: 'join', sessionId, groupId, role, requestId: newRequestId() });
      if (r.body.ok) epoch = r.body.data.epoch;
      return r;
    },
    ready() {
      return server.student(token, { op: 'ready', sessionId, ready: true, membershipEpoch: epoch, requestId: newRequestId() });
    },
    async state(): Promise<StudentState> {
      const r = await server.student<StudentState>(token, { op: 'state', sessionId });
      if (!r.body.ok) throw new Error(`상태 조회 실패: ${r.body.error.code}`);
      return r.body.data;
    },
    async act(action: StudentAction, requestId = newRequestId()) {
      const state = await client.state();
      return server.student<{ outcome: string; message: string | null }>(token, {
        op: 'action',
        sessionId,
        envelope: {
          requestId,
          expectedRevision: state.room?.revision ?? 0,
          expectedMission: state.room?.mission ?? 'M1',
          membershipEpoch: epoch,
          action,
        },
      });
    },
  };
  return client;
}
