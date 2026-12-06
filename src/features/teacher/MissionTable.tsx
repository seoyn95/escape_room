// 모둠별 미션 진행 표 (Figma T-05, T-09).
import { MISSION_IDS } from '../../../shared/constants';
import type { MissionStatus } from '../../../shared/types';
import type { TeacherRoomView } from '../../../shared/views';
import { Chip, type ChipColor } from '../../components/Chip';
import { groupName } from './groupText';
import styles from './Teacher.module.css';

const COLS = { M1: '미션 1 편지', M2: '미션 2 제어실', M3: '미션 3 기록' } as const;

function missionChip(room: TeacherRoomView, status: MissionStatus, isCurrent: boolean): [string, ChipColor] {
  if (status === 'SOLVED') return ['해결', 'green'];
  if (status === 'PASSED') return ['PASS', 'gray'];
  if (status === 'NOT_REACHED') return [room.status === 'LOBBY' ? '시작 전' : '미진입', 'gray'];
  if (room.status !== 'ACTIVE') return ['미완료', 'orange'];
  if (isCurrent && room.phase === 'LOCK') return ['비밀번호 입력 중', 'orange'];
  return ['진행 중', 'beige'];
}

function resultChip(room: TeacherRoomView): [string, ChipColor] {
  switch (room.status) {
    case 'SUCCESS':
      return ['성공', 'green'];
    case 'TIMEOUT':
      return ['시간 종료', 'orange'];
    case 'ENDED':
      return ['교사 종료', 'gray'];
    case 'LOBBY':
      return ['대기', 'orange'];
    default:
      return ['진행', 'green'];
  }
}

export function MissionTable({ rooms, title }: { rooms: TeacherRoomView[]; title: string }) {
  return (
    <section className={`${styles.panel} rise-in`} aria-label={title}>
      <h2 className={styles.panelTitle}>{title}</h2>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">모둠</th>
            {MISSION_IDS.map((id) => (
              <th key={id} scope="col">
                {COLS[id]}
              </th>
            ))}
            <th scope="col">열쇠</th>
            <th scope="col">결과</th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((room) => {
            const [r, rc] = resultChip(room);
            return (
              <tr key={room.groupId}>
                <th scope="row">{groupName(room)}</th>
                {MISSION_IDS.map((id) => {
                  const [t, c] = missionChip(room, room.missions[id].status, room.mission === id);
                  return (
                    <td key={id}>
                      <Chip color={c}>{t}</Chip>
                    </td>
                  );
                })}
                <td>{room.keys}/2</td>
                <td>
                  <Chip color={rc}>{r}</Chip>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
