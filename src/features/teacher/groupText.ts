// 교사 화면에 쓰는 글자 만들기 (명세 10.0절: 서버가 실제로 아는 정보만 문장으로 보여 준다).
import { groupNumber } from '../../../shared/constants';
import type { Role } from '../../../shared/types';
import type { TeacherRoomView, TeacherSessionView } from '../../../shared/views';
import type { ChipColor } from '../../components/Chip';

const DECODER: Record<'M1' | 'M2' | 'M3', Role> = { M1: 'B', M2: 'A', M3: 'B' };
const LOCKER: Record<'M1' | 'M2' | 'M3', Role> = { M1: 'A', M2: 'B', M3: 'A' };
const MISSION_LABEL = { M1: '미션 1 편지', M2: '미션 2 제어실', M3: '미션 3 기록' } as const;

export const groupName = (room: TeacherRoomView) => `${groupNumber(room.groupId)}모둠`;

/** 카드 오른쪽 위 상태 칩 */
export function stateChip(room: TeacherRoomView): [string, ChipColor] {
  switch (room.status) {
    case 'LOBBY':
      if (room.slots.A.ready && room.slots.B.ready) return ['준비 완료', 'green'];
      if (!room.slots.A.joined || !room.slots.B.joined) return [!room.slots.A.joined ? 'A팀 기다림' : 'B팀 기다림', 'orange'];
      return ['준비 기다림', 'orange'];
    case 'ACTIVE':
      return [room.mission ? MISSION_LABEL[room.mission] : '진행', 'beige'];
    case 'SUCCESS':
      return ['탈출 성공', 'green'];
    case 'TIMEOUT':
      return ['시간 종료', 'orange'];
    case 'ENDED':
      return ['종료', 'gray'];
  }
}

/** 접속 칩 글자 */
export function slotLabel(room: TeacherRoomView, role: Role): { text: string; ok: boolean } {
  const slot = room.slots[role];
  if (!slot.joined) return { text: '접속 전', ok: false };
  if (room.status === 'LOBBY') return { text: slot.ready ? '준비' : '접속', ok: slot.online };
  return { text: slot.online ? '접속' : '끊김', ok: slot.online };
}

/** 끊긴 자리가 있으면 그 팀과 끊긴 시간 (10초 넘게) */
export function disconnected(room: TeacherRoomView): { role: Role; seconds: number } | null {
  if (room.status !== 'ACTIVE' && room.status !== 'LOBBY') return null;
  for (const role of ['A', 'B'] as const) {
    const slot = room.slots[role];
    if (slot.joined && !slot.online && slot.lastSeenAgoSec !== null && slot.lastSeenAgoSec >= 10) return { role, seconds: slot.lastSeenAgoSec };
  }
  return null;
}

/** 모둠의 지금 상황을 한 문장으로 */
export function progressText(room: TeacherRoomView): string {
  const off = disconnected(room);
  if (off) return `${off.role}팀 연결이 ${off.seconds}초째 끊겼어요.`;
  if (room.status === 'LOBBY') {
    if (!room.slots.B.joined) return 'B팀 기기가 아직 들어오지 않았어요.';
    if (!room.slots.A.joined) return 'A팀 기기가 아직 들어오지 않았어요.';
    if (room.slots.A.ready && room.slots.B.ready) return '두 팀이 준비를 마쳤어요.';
    return '준비 완료를 기다리고 있어요.';
  }
  if (room.status === 'SUCCESS') return '탈출에 성공했어요!';
  if (room.status === 'TIMEOUT') return '활동 시간이 끝났어요.';
  if (room.status === 'ENDED') return '선생님이 활동을 마쳤어요.';
  const m = room.mission;
  if (!m) return '';
  if (room.phase === 'LOCK') return `${DECODER[m]}팀이 정답을 맞혔어요. ${LOCKER[m]}팀이 비밀번호를 입력하는 중이에요.`;
  if (m === 'M1') return room.cluesFound === 2 ? 'A팀이 단서를 모두 찾았어요. B팀이 편지를 복원하는 중이에요.' : `A팀이 단서 ${room.cluesFound}/2를 찾았어요.`;
  if (m === 'M2') return room.recordOpened ? 'B팀이 기록을 펼쳤어요. A팀이 장치를 조작하는 중이에요.' : 'B팀이 아직 이동 기록을 펼치지 않았어요.';
  return room.messagesOpened ? 'A팀이 수신기를 켰어요. B팀이 장부에서 기록을 찾는 중이에요.' : 'A팀이 아직 수신기를 켜지 않았어요.';
}

/** 지금 미션의 오답 횟수 */
export function errorsText(room: TeacherRoomView): string | null {
  if (!room.mission) return null;
  const m = room.missions[room.mission];
  return `오답: 문제 ${m.puzzleAttempts}회, 비밀번호 ${m.lockAttempts}회${m.hintUsed ? ', 힌트 사용' : ''}`;
}

/** "확인이 필요해요" 목록 (명세 S-18 v1.1) */
export function needs(session: TeacherSessionView): { title: string; detail: string; color: ChipColor; groupId: TeacherRoomView['groupId'] }[] {
  const items: ReturnType<typeof needs> = [];
  for (const room of session.rooms) {
    const off = disconnected(room);
    if (off) items.push({ groupId: room.groupId, color: 'red', title: `${groupName(room)} ${off.role}팀 연결 끊김`, detail: '같은 기기로 다시 들어오게 하거나, 자리 회수 뒤 새 기기로 입장해요.' });
    if (room.status === 'ACTIVE' && room.phase === 'LOCK' && room.mission) {
      const tries = room.missions[room.mission].lockAttempts;
      if (tries >= 3) items.push({ groupId: room.groupId, color: 'orange', title: `${groupName(room)} ${LOCKER[room.mission]}팀 비밀번호 ${tries}회 틀림`, detail: '정답을 맞힌 것을 확인했으면 잠금 지원을 눌러요.' });
    }
    if (session.status === 'RUNNING' && room.status === 'LOBBY' && room.slots.A.ready && room.slots.B.ready) {
      items.push({ groupId: room.groupId, color: 'orange', title: `${groupName(room)} 늦게 준비됨`, detail: '모둠 시작을 누르면 남은 시간 동안 할 수 있어요.' });
    }
  }
  return items;
}
