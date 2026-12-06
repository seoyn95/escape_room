// 관제판의 모둠 카드 (Figma T-04, T-05). 조작 버튼은 상황에 맞을 때만 보인다 (명세 S-18 v1.1).
import type { Role, SessionStatus } from '../../../shared/types';
import type { TeacherRoomView } from '../../../shared/views';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { KeyCount } from '../../components/KeyCount';
import { disconnected, errorsText, groupName, progressText, slotLabel, stateChip } from './groupText';
import styles from './Teacher.module.css';

export interface GroupCommands {
  startGroup: () => void;
  forcePass: () => void;
  assistLock: () => void;
  revoke: (role: Role) => void;
  openDetail: () => void;
}

interface GroupCardProps {
  room: TeacherRoomView;
  sessionStatus: SessionStatus;
  timeOver: boolean;
  commands: GroupCommands;
  busy: boolean;
}

export function GroupCard({ room, sessionStatus, timeOver, commands, busy }: GroupCardProps) {
  const [stateText, stateColor] = stateChip(room);
  const active = room.status === 'ACTIVE';
  const finished = room.status === 'SUCCESS' || room.status === 'TIMEOUT' || room.status === 'ENDED';
  const warn = disconnected(room) !== null;
  const canStart = sessionStatus === 'RUNNING' && !timeOver && room.status === 'LOBBY' && room.slots.A.ready && room.slots.B.ready;
  const canPass = active && !room.passUsed && room.mission !== 'M3';
  const canAssist = active && room.phase === 'LOCK';
  const started = sessionStatus !== 'LOBBY';

  return (
    <section className={`${styles.group} ${warn ? styles.groupWarn : ''} rise-in`} aria-label={groupName(room)}>
      <div className={styles.groupHead}>
        <h2>{groupName(room)}</h2>
        <Chip color={stateColor}>{stateText}</Chip>
      </div>
      <div className={styles.teams}>
        {(['A', 'B'] as const).map((role) => {
          const s = slotLabel(room, role);
          return (
            <span key={role} className={styles.team}>
              {role}팀 <Chip color={s.ok ? 'green' : room.slots[role].joined ? 'red' : 'gray'}>{(s.ok ? '● ' : '○ ') + s.text}</Chip>
            </span>
          );
        })}
      </div>
      {started && (
        <div className={styles.keysRow}>
          <KeyCount keys={room.keys} size={24} />
          <Chip color={room.passUsed ? 'gray' : 'beige'}>{room.passUsed ? 'PASS 사용' : room.passPending ? 'PASS 요청 중' : 'PASS 가능'}</Chip>
        </div>
      )}
      <p className={`${styles.progress} ${warn ? styles.progressWarn : ''}`}>{progressText(room)}</p>
      {active && <p className={styles.errors}>{errorsText(room)}</p>}
      <div className={styles.actions}>
        {canStart && (
          <Button size="small" disabled={busy} onClick={commands.startGroup}>
            모둠 시작
          </Button>
        )}
        {canAssist && (
          <Button size="small" disabled={busy} onClick={commands.assistLock}>
            잠금 지원
          </Button>
        )}
        {canPass && (
          <Button size="small" variant="secondary" disabled={busy} onClick={commands.forcePass}>
            교사 PASS
          </Button>
        )}
        {started && (
          <Button size="small" variant="secondary" onClick={commands.openDetail}>
            정답 보기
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
      </div>
    </section>
  );
}
