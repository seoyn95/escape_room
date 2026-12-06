// 모둠 상세 (Figma T-06): 모둠 요약과 조작, A팀/B팀 상태, 진행 이력, 정답표.
// 정답이 보이므로 이 화면은 프로젝터에 띄우지 않는다.
import { MISSION_IDS } from '../../../shared/constants';
import type { MissionId, Role, SessionStatus } from '../../../shared/types';
import type { TeacherRoomView } from '../../../shared/views';
import { Button } from '../../components/Button';
import { Chip, type ChipColor } from '../../components/Chip';
import { KeyCount } from '../../components/KeyCount';
import { AnswerSheet } from './AnswerSheet';
import type { GroupCommands } from './GroupCard';
import { groupName, progressText, stateChip } from './groupText';
import styles from './Teacher.module.css';

const ROLE_TASKS: Record<MissionId, Record<Role, string>> = {
  M1: { A: '단서 찾기, 상자 비밀번호 입력', B: '편지 복원' },
  M2: { A: '장치 조작', B: '이동 기록 읽기, 제어실 문 비밀번호 입력' },
  M3: { A: '메시지 수신, 금고 비밀번호 입력', B: '장부 대조' },
};
const MISSION_TITLES: Record<MissionId, string> = { M1: '01  비밀 편지', M2: '02  교통수단 제어실', M3: '03  비밀 약속 기록' };

function historyChip(room: TeacherRoomView, id: MissionId): [string, ChipColor] {
  const m = room.missions[id];
  if (m.status === 'SOLVED') return [m.assisted ? '해결 (교사 잠금 지원)' : '해결, 열쇠 1개', 'green'];
  if (m.status === 'PASSED') return [m.passedBy === 'TEACHER' ? 'PASS (교사)' : 'PASS (두 팀 동의)', 'gray'];
  if (m.status === 'NOT_REACHED') return ['미진입', 'gray'];
  return [room.status === 'ACTIVE' ? `진행 중, 오답 ${m.puzzleAttempts + m.lockAttempts}회` : '미완료', room.status === 'ACTIVE' ? 'beige' : 'orange'];
}

interface GroupDetailProps {
  room: TeacherRoomView;
  sessionStatus: SessionStatus;
  commands: GroupCommands;
  busy: boolean;
  onBack: () => void;
}

export function GroupDetail({ room, sessionStatus, commands, busy, onBack }: GroupDetailProps) {
  const [stateText, stateColor] = stateChip(room);
  const active = room.status === 'ACTIVE';
  const finished = room.status === 'SUCCESS' || room.status === 'TIMEOUT' || room.status === 'ENDED';
  const canPass = active && !room.passUsed && room.mission !== 'M3';

  return (
    <div className={styles.detail}>
      <div className={styles.detailMain}>
        <section className={`${styles.panel} rise-in`} aria-label="모둠 요약">
          <div className={styles.detailHead}>
            <h2 className={styles.detailName}>{groupName(room)}</h2>
            <Chip color={stateColor}>{stateText}</Chip>
            <KeyCount keys={room.keys} size={24} />
            <Chip color={room.passUsed ? 'gray' : 'beige'}>{room.passUsed ? 'PASS 사용' : 'PASS 가능'}</Chip>
          </div>
          <p className={styles.progress}>{progressText(room)}</p>
          <div className={styles.actions}>
            {sessionStatus === 'RUNNING' && room.status === 'LOBBY' && room.slots.A.ready && room.slots.B.ready && (
              <Button size="small" disabled={busy} onClick={commands.startGroup}>
                모둠 시작
              </Button>
            )}
            {active && room.phase === 'LOCK' && (
              <Button size="small" disabled={busy} onClick={commands.assistLock}>
                잠금 지원 (정답을 맞힌 뒤에만)
              </Button>
            )}
            {canPass && (
              <Button size="small" variant="secondary" disabled={busy} onClick={commands.forcePass}>
                교사 PASS
              </Button>
            )}
            {!finished &&
              (['A', 'B'] as const).map((role) =>
                room.slots[role].joined ? (
                  <Button key={role} size="small" variant={room.slots[role].online ? 'secondary' : 'soft-danger'} disabled={busy} onClick={() => commands.revoke(role)}>
                    {role} 자리 회수
                  </Button>
                ) : null,
              )}
            <Button size="small" variant="secondary" onClick={onBack}>
              전체 관제로
            </Button>
          </div>
          {active && !canPass && <p className={styles.muted}>교사 PASS는 이미 PASS를 쓴 모둠이나 미션 3에서는 쓸 수 없어요.</p>}
        </section>

        <div className={styles.teamCards}>
          {(['A', 'B'] as const).map((role) => {
            const slot = room.slots[role];
            const off = slot.joined && !slot.online;
            return (
              <section key={role} className={`${styles.panel} ${off ? styles.groupWarn : ''} rise-in`} aria-label={`${role}팀`}>
                <div className={styles.groupHead}>
                  <h2 className={styles.panelTitle}>{role}팀</h2>
                  <Chip color={!slot.joined ? 'gray' : slot.online ? 'green' : 'red'}>
                    {!slot.joined ? '자리 비어 있음' : slot.online ? '● 접속 중' : `○ 연결 끊김${slot.lastSeenAgoSec !== null ? ` (${slot.lastSeenAgoSec}초)` : ''}`}
                  </Chip>
                </div>
                {room.mission && <p className={styles.teamTask}>지금 맡은 일: {ROLE_TASKS[room.mission][role]}</p>}
                {off && <p className={styles.muted}>다시 접속하면 하던 곳부터 이어서 해요. 기기가 고장 났다면 자리 회수 뒤 새 기기로 입장해요.</p>}
              </section>
            );
          })}
        </div>

        <section className={`${styles.panel} rise-in`} aria-label="진행 이력">
          <h2 className={styles.panelTitle}>진행 이력</h2>
          <div className={styles.history}>
            {MISSION_IDS.map((id) => {
              const [t, c] = historyChip(room, id);
              return (
                <div key={id} className={styles.historyItem}>
                  <strong>{MISSION_TITLES[id]}</strong>
                  <Chip color={c}>{t}</Chip>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <AnswerSheet title={`${groupName(room)} 정답표`} answers={room.answers} />
    </div>
  );
}
