// M2 B팀 이동 기록 (Figma 3-02, 3-03, 명세 S-07).
// 기록을 펼쳐야 A팀이 장치를 작동할 수 있다. 동사(骑, 坐)는 B팀 화면에 없다.
import { M2_VEHICLES, TOKENS } from '../../../shared/vocabulary';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card, CardTitle } from '../../components/Card';
import { SceneFooter, SceneSpacer } from '../../components/Scene';
import { VehiclePic } from '../../components/VehiclePic';
import { PICTURES } from '../../content/images';
import { useActionRunner } from '../../hooks/useActionRunner';
import { GameScene } from '../game/GameScene';
import type { ScreenProps } from '../game/types';
import styles from './Mission2.module.css';

export function TransportRecord({ view, send }: ScreenProps<'M2_RECORD'>) {
  const { run, pending, feedback } = useActionRunner(send);

  if (!view.opened || !view.vehicles) {
    return (
      <GameScene bg="workshop">
        <SceneSpacer />
        <Card center>
          <img src={PICTURES.scroll} alt="이동 기록 종이" className={styles.scroll} />
          <CardTitle size="big">비밀 이동 기록</CardTitle>
          <p>오늘 이용할 교통수단 {M2_VEHICLES.length}개가 순서대로 적혀 있어요.</p>
        </Card>
        {feedback?.tone === 'error' && <Alert kind="error">{feedback.text}</Alert>}
        <SceneSpacer />
        <SceneFooter>
          <Button wide loading={pending} onClick={() => run({ type: 'OPEN_RECORD' })}>
            기록 펼치기
          </Button>
        </SceneFooter>
      </GameScene>
    );
  }

  return (
    <GameScene bg="workshop">
      <Card gap="normal" label="비밀 이동 기록">
        <CardTitle>비밀 이동 기록</CardTitle>
        <ol className={styles.record}>
          {view.vehicles.map((vehicle, index) => (
            <li key={vehicle} className={styles.recordItem}>
              <span className={styles.number}>{index + 1}</span>
              <VehiclePic vehicle={vehicle} width={70} />
              <span className={styles.recordText}>
                <span lang="zh-Hans" className={styles.recordHanzi}>
                  {TOKENS[vehicle].hanzi}
                </span>
                <span className={styles.recordPinyin}>{TOKENS[vehicle].pinyin}</span>
              </span>
            </li>
          ))}
        </ol>
      </Card>
      <Alert kind="info">1번부터 {view.vehicles.length}번까지 순서대로 중국어로 읽어 주세요. 화면은 보여 주지 마세요!</Alert>
      <SceneSpacer />
      <SceneFooter>
        <Button wide disabled>
          제어실 문 열기 (친구가 장치를 작동하면 열려요)
        </Button>
      </SceneFooter>
    </GameScene>
  );
}
