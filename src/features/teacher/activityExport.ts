import { groupNumber, MISSION_IDS } from '../../../shared/constants';
import type { ActivityEventView, GroupAnalytics, SessionAnalytics } from '../../../shared/sessionAnalytics';
import type { RoomStatus } from '../../../shared/types';
import { MISSION_STATUS_LABELS } from '../../content/labels';

export const GROUP_STATUS: Record<RoomStatus, string> = {
  LOBBY: '시작 전', ACTIVE: '진행 중', SUCCESS: '탈출 성공', TIMEOUT: '시간 종료', ENDED: '교사 종료',
};

export const EVENT_LABELS = {
  JOIN: '입장', LEAVE: '나가기', REVOKE: '교사 자리 회수', START: '모둠 시작', ACTION: '학생 행동',
  TEACHER_PASS: '교사 PASS', TEACHER_ASSIST: '교사 잠금 지원', ESCAPE: '탈출 성공', TIMEOUT: '시간 종료', END: '교사 종료',
} as const;

export const ACTION_LABELS = {
  DISCOVER_OBJECT: '단서 조사', OPEN_RECORD: '이동 기록 열기', OPEN_MESSAGES: '메시지 확인',
  SUBMIT_PUZZLE: '정답 제출', SUBMIT_LOCK: '비밀번호 제출', REQUEST_PASS: 'PASS 요청', ACCEPT_PASS: 'PASS 동의',
  DECLINE_PASS: 'PASS 거절', CANCEL_PASS: 'PASS 취소', USE_HINT: '힌트 보기',
} as const;

export const OUTCOME_LABELS = {
  CORRECT: '정답', WRONG: '오답', FOUND: '단서 발견', NOTHING: '단서 없음', ALREADY: '이미 확인',
  OPENED: '열기 완료', SOLVED: '열쇠 획득', PASS_REQUESTED: '요청됨', PASS_PENDING: '응답 대기',
  PASSED: '건너뜀', PASS_DECLINED: '거절됨', PASS_CANCELLED: '취소됨', HINT_SHOWN: '힌트 열림',
} as const;

const REASON_LABELS: Record<string, string> = {
  PUZZLE_MISMATCH: '미션 정답 불일치', PIN_MISMATCH: '비밀번호 불일치', TIME_LIMIT_REACHED: '제한 시간 도달', TWO_KEYS_COLLECTED: '열쇠 2개 획득',
  TEACHER_ENDED_SESSION: '교사가 수업 종료', technical_issue: '기기 또는 연결 문제', time_management: '시간 관리',
};

export function eventReason(event: ActivityEventView): string {
  return event.reason ? (REASON_LABELS[event.reason] ?? event.reason) : '';
}

export function connectionLabel(connection: GroupAnalytics['connections']['A']): string {
  if (!connection.joined) return '자리 비어 있음';
  if (connection.online) return '접속 중';
  return connection.lastSeenAgoSec === null ? '최근 신호 없음' : '연결 끊김';
}

function csv(rows: (string | number | null)[][]): string {
  return '\ufeff' + rows.map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n') + '\r\n';
}

export function groupCsv(analysis: SessionAnalytics): string {
  return csv([
    ['수업 참조', '제한 시간(초)', '누적 입장 기기', '입장 기기 수 하한', '현재 접속 기기', '모둠', '상태', 'A팀 입장 건수', 'B팀 입장 건수', 'A팀 연결 상태', 'A팀 마지막 신호 경과(초)', 'B팀 연결 상태', 'B팀 마지막 신호 경과(초)', '시작 지연(초)', '탈출 소요(초)', '열쇠',
      ...MISSION_IDS.flatMap((id) => ['상태', '문제 오답', '암호 오답', '힌트', '교사 잠금 지원', 'PASS 처리', '해독(초)', '완료(초)'].map((label) => `${id} ${label}`))],
    ...analysis.groups.map((group) => [
      analysis.sessionRef, analysis.durationSec, analysis.joinedDevices, Number(analysis.joinedDevicesPartial), analysis.onlineDevices,
      groupNumber(group.groupId), GROUP_STATUS[group.status], group.joins.A, group.joins.B,
      connectionLabel(group.connections.A), group.connections.A.lastSeenAgoSec, connectionLabel(group.connections.B), group.connections.B.lastSeenAgoSec,
      group.startDelaySec, group.escapeSec, group.keys,
      ...MISSION_IDS.flatMap((id) => {
        const m = group.missions[id];
        return [MISSION_STATUS_LABELS[m.status], m.puzzleAttempts, m.lockAttempts, m.hints, Number(m.assisted), m.passedBy, m.decodedSec, m.completedSec];
      }),
    ]),
  ]);
}

export function eventCsv(analysis: SessionAnalytics): string {
  return csv([
    ['수업 참조', '수업 생성 후(초)', '모둠', '팀', '미션', '이벤트', '행동', '결과', '사유 코드', '사유', '일부 이력 누락'],
    ...analysis.events.map((event) => [
      analysis.sessionRef, event.elapsedSec, groupNumber(event.groupId), event.role ?? '', event.mission ?? '', EVENT_LABELS[event.kind],
      event.action ? ACTION_LABELS[event.action] : '', event.outcome ? OUTCOME_LABELS[event.outcome] : '',
      event.reason ?? '', eventReason(event), Number(analysis.eventsPartial),
    ]),
  ]);
}

export function saveActivityFile(name: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
