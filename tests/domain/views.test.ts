// 역할별 화면 정보에 보면 안 되는 내용이 섞이지 않는지 검사 (명세 13.4절, D-14, I-19, I-22)
import { describe, expect, it } from 'vitest';
import type { Role } from '../../shared/types';
import { getGroupContent } from '../../server/content/groupContent';
import { buildRoleView, buildSharedView, buildStudentState } from '../../server/views/studentView';
import { buildTeacherState } from '../../server/views/teacherView';
import { act, makeStarted, passByStudents, solveM1, solveM2, T0, UID_A, UID_B } from '../helpers/game';

const ONLINE = { A: true, B: true };
const content = getGroupContent('g1');

function viewJson(doc: ReturnType<typeof makeStarted>, role: Role): string {
  return JSON.stringify(buildRoleView(doc.rooms.g1!, role, content));
}

describe('M1 정보 공개', () => {
  it('A는 조사한 사물의 단서만 보고, 후보 카드와 비밀번호는 못 본다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    const view = buildRoleView(doc.rooms.g1!, 'A', content);
    expect(view.screen).toBe('M1_EXPLORE');
    if (view.screen !== 'M1_EXPLORE') return;
    expect(view.cluesFound).toBe(1);
    expect(view.objects.find((o) => o.id === 'bag')?.result).toEqual({ kind: 'clue', token: 'park' });
    // 조사하지 않은 화분의 단서는 보내지 않는다
    expect(view.objects.find((o) => o.id === 'plant')?.result).toBeNull();
    expect(viewJson(doc, 'A')).not.toContain('soccer');
    expect(viewJson(doc, 'A')).not.toContain('318');
  });

  it('B는 후보 카드만 보고 단서 위치와 비밀번호는 못 본다. 색깔은 힌트 전에는 없다', () => {
    const doc = makeStarted();
    const view = buildRoleView(doc.rooms.g1!, 'B', content);
    expect(view.screen).toBe('M1_BUILD');
    if (view.screen !== 'M1_BUILD') return;
    expect(view.candidates.map((c) => c.id)).toEqual(['borrow', 'park', 'soccer', 'library']);
    expect(view.candidates.every((c) => c.category === null)).toBe(true);
    expect(view.gateOpen).toBe(false);
    const json = viewJson(doc, 'B');
    expect(json).not.toContain('318');
    expect(json).not.toContain('bag');
    expect(json).not.toContain('plant');
  });

  it('B가 정답을 맞히면 B만 비밀번호를 보고 A에게는 가지 않는다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'plant' }, T0);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: ['park', 'soccer'] } }, T0);
    const b = buildRoleView(doc.rooms.g1!, 'B', content);
    expect(b).toMatchObject({ screen: 'RELAY', mission: 'M1', code: '318' });
    const a = buildRoleView(doc.rooms.g1!, 'A', content);
    expect(a.screen).toBe('LOCK');
    expect(JSON.stringify(a)).not.toContain('318');
  });
});

describe('M2 정보 공개', () => {
  it('A(동사 입력)는 교통수단 순서를 못 본다', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    act(doc, UID_B, { type: 'OPEN_RECORD' }, T0);
    const a = buildRoleView(doc.rooms.g1!, 'A', content);
    expect(a.screen).toBe('M2_PANEL');
    for (const vehicle of ['bike', 'subway', 'ebike', 'bus']) {
      expect(JSON.stringify(a)).not.toContain(vehicle);
    }
    const b = buildRoleView(doc.rooms.g1!, 'B', content);
    expect(b).toMatchObject({ screen: 'M2_RECORD', opened: true, vehicles: ['bike', 'subway', 'bus'] });
  });

  it('기록을 펼치기 전에는 B에게도 목록을 보내지 않는다', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    expect(buildRoleView(doc.rooms.g1!, 'B', content)).toEqual({ screen: 'M2_RECORD', opened: false, vehicles: null });
  });

  it('D-14 M2 정답 뒤 비밀번호는 A만 보고 B(잠금)는 못 본다', () => {
    const doc = makeStarted();
    solveM1(doc, T0);
    act(doc, UID_B, { type: 'OPEN_RECORD' }, T0);
    act(doc, UID_A, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs: ['RIDE', 'SIT', 'SIT'] } }, T0);
    expect(buildRoleView(doc.rooms.g1!, 'A', content)).toMatchObject({ screen: 'RELAY', code: '742' });
    const b = buildRoleView(doc.rooms.g1!, 'B', content);
    expect(b.screen).toBe('LOCK');
    expect(JSON.stringify(b)).not.toContain('742');
  });
});

describe('M3 정보 공개', () => {
  it('메시지를 확인하기 전에는 A에게 문장을 보내지 않고, A는 장부를 못 본다', () => {
    const doc = makeStarted();
    passByStudents(doc, T0);
    solveM2(doc, T0 + 1000);
    expect(buildRoleView(doc.rooms.g1!, 'A', content)).toEqual({ screen: 'M3_MESSAGES', opened: false, messages: null });
    act(doc, UID_A, { type: 'OPEN_MESSAGES' }, T0 + 2000);
    const a = viewJson(doc, 'A');
    expect(a).toContain('我们坐地铁去吧。');
    expect(a).not.toContain('293');
    expect(a).not.toContain('624');
  });

  it('B는 장부의 A, B 기록을 같은 모양으로 받는다 (정답 표시 없음)', () => {
    const doc = makeStarted();
    passByStudents(doc, T0);
    solveM2(doc, T0 + 1000);
    const b = buildRoleView(doc.rooms.g1!, 'B', content);
    expect(b.screen).toBe('M3_LEDGER');
    if (b.screen !== 'M3_LEDGER') return;
    expect(b.records.map((r) => r.id)).toEqual(['A', 'B']);
    expect(JSON.stringify(b)).not.toContain('correct');
    expect(b.records.every((r) => Object.keys(r).join() === 'id,weather,place,vehicle,code')).toBe(true);
  });
});

describe('공통 정보와 결과', () => {
  it('공통 정보에는 학생 uid가 들어가지 않는다', () => {
    const doc = makeStarted();
    const state = buildStudentState(doc, UID_A, ONLINE, T0);
    const json = JSON.stringify(state);
    expect(json).not.toContain(UID_A);
    expect(json).not.toContain(UID_B);
    expect(state.me).toEqual({ groupId: 'g1', role: 'A', epoch: 1 });
  });

  it('자리에 없는 학생에게는 모둠 정보를 주지 않는다', () => {
    const doc = makeStarted();
    const state = buildStudentState(doc, 'stranger', ONLINE, T0);
    expect(state.me).toBeNull();
    expect(state.room).toBeNull();
    expect(state.view).toBeNull();
  });

  it('PASS 요청은 시간이 지나면 공통 정보에서 보이지 않는다', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'REQUEST_PASS' }, T0);
    expect(buildSharedView(doc.rooms.g1!, ONLINE, T0 + 1000).passRequest?.requester).toBe('A');
    expect(buildSharedView(doc.rooms.g1!, ONLINE, T0 + 15_000).passRequest).toBeNull();
  });

  it('D-40 끝난 뒤에는 복습 문장 두 개와 각 미션 결과를 보여 준다', () => {
    const doc = makeStarted();
    passByStudents(doc, T0);
    solveM2(doc, T0 + 1000);
    act(doc, UID_A, { type: 'OPEN_MESSAGES' }, T0 + 2000);
    act(doc, UID_B, { type: 'SUBMIT_PUZZLE', answer: { kind: 'M3', recordId: 'B' } }, T0 + 2000);
    act(doc, UID_A, { type: 'SUBMIT_LOCK', pin: '293' }, T0 + 2000);
    const view = buildRoleView(doc.rooms.g1!, 'B', content);
    expect(view.screen).toBe('RESULT');
    if (view.screen !== 'RESULT') return;
    expect(view.review.map((r) => r.sentence.hanzi)).toEqual(['我们去公园踢足球。', '我们坐地铁去吧。']);
    expect(view.review[0].missionStatus).toBe('PASSED');
  });

  it('교사 정보에는 모둠별 정답표가 들어간다', () => {
    const doc = makeStarted();
    const presence = { g1: { A: { online: true, agoSec: 1 }, B: { online: false, agoSec: 14 } } };
    const teacher = buildTeacherState(doc, presence, T0);
    expect(teacher.rooms[0].answers.m1.code).toBe('318');
    expect(teacher.rooms[0].answers.m3).toEqual({ correctRecord: 'B', code: '293' });
    expect(JSON.stringify(teacher)).not.toContain(UID_A);
  });

  it('v1.1 교사 정보에는 서버가 아는 진행 정보와 끊긴 시간이 들어간다 (명세 26.5절)', () => {
    const doc = makeStarted();
    act(doc, UID_A, { type: 'DISCOVER_OBJECT', objectId: 'bag' }, T0);
    const presence = { g1: { A: { online: true, agoSec: 1 }, B: { online: false, agoSec: 14 } } };
    let room = buildTeacherState(doc, presence, T0).rooms[0];
    expect(room.cluesFound).toBe(1);
    expect(room.recordOpened).toBe(false);
    expect(room.slots.A).toEqual({ joined: true, ready: true, online: true, lastSeenAgoSec: 1 });
    expect(room.slots.B).toEqual({ joined: true, ready: true, online: false, lastSeenAgoSec: 14 });
    solveM1(doc, T0 + 1000);
    act(doc, UID_B, { type: 'OPEN_RECORD' }, T0 + 2000);
    room = buildTeacherState(doc, presence, T0 + 2000).rooms[0];
    expect(room.recordOpened).toBe(true);
    expect(room.messagesOpened).toBe(false);
  });
});
