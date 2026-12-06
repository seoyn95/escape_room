// 결과 화면 (Figma 6-01 ~ 6-04, 명세 S-13, S-14).
// 위: 제목, 모둠, 열쇠, 미션별 결과. 아래: 오늘 배운 두 표현(병음 포함). 학생이 누를 버튼은 없다.
import { MISSION_IDS, groupNumber } from '../../../shared/constants';
import type { MissionStatus } from '../../../shared/types';
import type { Membership, RoomSharedView } from '../../../shared/views';
import { Card, CardTitle } from '../../components/Card';
import { Chip, type ChipColor } from '../../components/Chip';
import { KeyCount } from '../../components/KeyCount';
import { Scene, SceneSpacer } from '../../components/Scene';
import { MISSION_SHORT, MISSION_STATUS_LABELS } from '../../content/labels';
import type { ViewOf } from '../game/types';
import styles from './Result.module.css';

const STATUS_COLOR: Record<MissionStatus, ChipColor> = { SOLVED: 'green', PASSED: 'gray', IN_PROGRESS: 'orange', NOT_REACHED: 'gray' };

interface ResultScreenProps {
  view: ViewOf<'RESULT'>;
  room: RoomSharedView;
  me: Membership;
}

export function ResultScreen({ view, room, me }: ResultScreenProps) {
  const success = room.status === 'SUCCESS';
  const visibleMissions = MISSION_IDS.filter((id) => !(success && id === 'M3' && room.progress.M3 === 'NOT_REACHED'));
  const title = success ? '탈출 성공!' : room.endReason === 'TEACHER' ? '선생님이 활동을 마쳤어요' : '활동 시간이 끝났어요';
  const sub = success
    ? null
    : room.endReason === 'TEACHER'
      ? `열쇠 ${room.keys}개를 모았어요. 오늘 배운 표현을 함께 읽어 봐요.`
      : `열쇠 ${room.keys}개를 모았어요. 끝까지 함께해서 멋졌어요!`;

  return (
    <Scene bg={success ? 'success' : 'door'}>
      <Card center gap="small" motion="pop" label="결과">
        {success && (
          <span lang="zh-Hans" className={styles.zh}>
            成功了！
          </span>
        )}
        <CardTitle size={success ? 'normal' : 'big'}>{title}</CardTitle>
        {sub && <p className={styles.sub}>{sub}</p>}
        <div className={styles.row}>
          <Chip color="beige">{groupNumber(me.groupId)}모둠</Chip>
          <KeyCount keys={room.keys} size={30} />
        </div>
        <div className={styles.row}>
          {visibleMissions.map((id) => (
            <Chip key={id} color={STATUS_COLOR[room.progress[id]]}>
              {MISSION_SHORT[id]} {MISSION_STATUS_LABELS[room.progress[id]]}
            </Chip>
          ))}
        </div>
      </Card>
      <SceneSpacer />
      <Card gap="normal" delay={0.3} label="오늘 배운 두 표현">
        <CardTitle>오늘 배운 두 표현을 함께 읽어요</CardTitle>
        {view.review.map((item) => (
          <div key={item.sentence.hanzi} className={styles.review}>
            <span lang="zh-Hans" className={styles.reviewHanzi}>
              {item.sentence.hanzi}
            </span>
            <span className={styles.reviewPinyin}>{item.sentence.pinyin}</span>
            {item.missionStatus === 'PASSED' && <Chip color="gray">이번에 건너뛴 문제의 문장이에요</Chip>}
          </div>
        ))}
        <p className={styles.foot}>🙋 손을 들어 선생님께 알려 주세요.</p>
      </Card>
    </Scene>
  );
}
