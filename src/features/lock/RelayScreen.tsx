// 정답을 맞힌 쪽의 비밀번호 전달 화면 (Figma 2-13, 3-08, 5-07, 명세 S-06).
// 맞힌 내용(병음 포함)과 큰 비밀번호를 보여 준다. 복사 버튼은 일부러 두지 않는다 (말로 전달하게).
import type { RelaySolved } from '../../../shared/views';
import { verbPhrase } from '../../../shared/vocabulary';
import { Alert } from '../../components/Alert';
import { Card, CardHeader } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { SceneSpacer } from '../../components/Scene';
import { VehiclePic } from '../../components/VehiclePic';
import { LOCK_NAMES } from '../../content/labels';
import { GameScene } from '../game/GameScene';
import type { ScreenProps } from '../game/types';
import { RecordCard } from '../mission3/RecordCard';
import styles from './Lock.module.css';

const SCENE = { M1: 'letterDesk', M2: 'workshop', M3: 'recordRoom' } as const;
const CODE_LABEL = { M1: '상자 비밀번호', M2: '제어실 문 비밀번호', M3: '금고 비밀번호' } as const;

export function RelayScreen({ view }: ScreenProps<'RELAY'>) {
  const lockTeam = view.mission === 'M2' ? 'B팀' : 'A팀';
  return (
    <GameScene bg={SCENE[view.mission]}>
      <SolvedCard solved={view.solved} />
      <Card center gap="small" delay={0.1} label={CODE_LABEL[view.mission]}>
        <span className={styles.codeLabel}>{CODE_LABEL[view.mission]}</span>
        <span className={`${styles.code} pop-in`} style={{ animationDelay: '0.45s' }} aria-label={`비밀번호 ${view.code.split('').join(' ')}`}>
          {view.code.split('').join('  ')}
        </span>
      </Card>
      <Alert kind="info">
        {lockTeam} 친구에게 번호를 말로 알려 주세요. 친구가 {LOCK_NAMES[view.mission].nameWithObject} 여는 중이에요.
      </Alert>
      <SceneSpacer />
    </GameScene>
  );
}

function SolvedCard({ solved }: { solved: RelaySolved }) {
  if (solved.kind === 'M1') {
    return (
      <Card tone="paper" center gap="small" label="편지 복원 성공">
        <Chip color="green">편지 복원 성공!</Chip>
        <span lang="zh-Hans" className={styles.sentence}>
          {solved.sentence.hanzi}
        </span>
        <span className={styles.pinyin}>{solved.sentence.pinyin}</span>
      </Card>
    );
  }
  if (solved.kind === 'M2') {
    return (
      <Card gap="normal" label="장치 작동 성공">
        <CardHeader title="장치 작동 성공!" right={<Chip color="green">정답</Chip>} />
        <ol className={styles.phrases}>
          {solved.phrases.map(({ vehicle, verb }) => {
            const phrase = verbPhrase(verb, vehicle);
            return (
              <li key={vehicle} className={styles.phrase}>
                <VehiclePic vehicle={vehicle} width={52} />
                <span lang="zh-Hans" className={styles.phraseHanzi}>
                  {phrase.hanzi}
                </span>
                <span className={styles.phrasePinyin}>{phrase.pinyin}</span>
              </li>
            );
          })}
        </ol>
      </Card>
    );
  }
  return (
    <Card gap="normal" label="맞는 기록">
      <CardHeader title="맞는 기록을 찾았어요!" right={<Chip color="green">정답</Chip>} />
      <RecordCard record={solved.record} selected />
    </Card>
  );
}
