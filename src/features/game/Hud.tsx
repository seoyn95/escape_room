// 상단 정보판 (Figma UI/상단 정보판, 명세 9.3절).
// 왼쪽: 모둠과 팀, 미션 이름, 친구 연결. 가운데: 남은 시간, 열쇠. 오른쪽: PASS 버튼.
import { groupNumber } from '../../../shared/constants';
import type { Membership, RoomSharedView } from '../../../shared/views';
import { KeyCount } from '../../components/KeyCount';
import { MISSION_HUD_NAMES, teamName } from '../../content/labels';
import { formatSeconds, useCountdown } from '../../hooks/useCountdown';
import type { ConnectionStatus } from '../../hooks/usePolling';
import { otherRoleOf } from './roles';
import styles from './Hud.module.css';

interface HudProps {
  room: RoomSharedView;
  me: Membership;
  connection: ConnectionStatus;
  onPass: () => void;
}

export function Hud({ room, me, connection, onPass }: HudProps) {
  const remaining = useCountdown(room.status === 'ACTIVE' ? room.deadlineAt : null);
  const warning = remaining !== null && remaining <= 30;
  const friend = otherRoleOf(me.role);
  const friendOnline = room.online[friend];
  const reconnecting = connection === 'reconnecting';
  const passDone = room.passUsed;

  return (
    <header className={styles.hud}>
      <div className={styles.left}>
        <span className={styles.group}>
          {groupNumber(me.groupId)}모둠 {teamName(me.role)}
        </span>
        <span className={styles.mission}>{room.mission ? MISSION_HUD_NAMES[room.mission] : '숲속 비밀의 방'}</span>
        <span className={styles.conn}>
          <span className={`${styles.dot} ${reconnecting ? styles.dotWarn : friendOnline ? '' : styles.dotOff}`} aria-hidden="true" />
          {reconnecting ? '다시 연결 중…' : friendOnline ? '친구 접속 중' : '친구 접속 대기'}
        </span>
      </div>
      <div className={styles.mid}>
        {remaining !== null && (
          <span className={`${styles.time} ${warning ? styles.warning : ''}`} aria-label={`남은 시간 ${formatSeconds(remaining)}`}>
            {formatSeconds(remaining)}
          </span>
        )}
        <KeyCount keys={room.keys} />
      </div>
      <button type="button" className={`${styles.pass} ${passDone ? styles.passDone : ''}`} onClick={onPass} aria-label={passDone ? 'PASS 사용 완료' : 'PASS (이 문제 건너뛰기)'}>
        {passDone ? '완료' : 'PASS'}
      </button>
      <TimerAnnouncer remaining={remaining} />
    </header>
  );
}

/** 화면 읽기 도구에는 30초, 10초, 종료 때만 알린다 (매초 읽지 않음) */
function TimerAnnouncer({ remaining }: { remaining: number | null }) {
  let text = '';
  if (remaining !== null && remaining <= 30 && remaining > 25) text = '30초 남았어요.';
  else if (remaining !== null && remaining <= 10 && remaining > 5) text = '10초 남았어요.';
  else if (remaining === 0) text = '시간이 끝났어요.';
  return (
    <span className="visually-hidden" aria-live="polite">
      {text}
    </span>
  );
}
