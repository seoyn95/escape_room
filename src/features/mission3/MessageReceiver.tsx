// M3 A팀 비밀 메시지 (Figma 5-02, 5-03, 명세 S-09).
// 수신기를 켜면 세 메시지가 한 번에 열린다. 해석은 보여 주지 않고, 음원이 없어 소리 버튼은 두지 않는다.
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card, CardTitle } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { SceneFooter, SceneSpacer } from '../../components/Scene';
import { PICTURES } from '../../content/images';
import { useActionRunner } from '../../hooks/useActionRunner';
import { GameScene } from '../game/GameScene';
import type { ScreenProps } from '../game/types';
import styles from './Mission3.module.css';

const TOPIC_LABELS = { weather: '① 날씨', promise: '② 약속', move: '③ 이동' } as const;

export function MessageReceiver({ view, send }: ScreenProps<'M3_MESSAGES'>) {
  const { run, pending, feedback } = useActionRunner(send);

  if (!view.opened || !view.messages) {
    return (
      <GameScene bg="recordRoom">
        <SceneSpacer />
        <Card center>
          <img src={PICTURES.radio} alt="수신기" className={styles.radioPic} />
          <CardTitle>비밀 메시지 3개가 도착했어요</CardTitle>
          <p>수신기를 켜면 세 메시지가 한 번에 열려요.</p>
        </Card>
        {feedback?.tone === 'error' && <Alert kind="error">{feedback.text}</Alert>}
        <SceneSpacer />
        <SceneFooter>
          <Button wide loading={pending} onClick={() => run({ type: 'OPEN_MESSAGES' })}>
            수신기 켜기
          </Button>
        </SceneFooter>
      </GameScene>
    );
  }

  return (
    <GameScene bg="recordRoom">
      <Card gap="normal" label="비밀 메시지">
        <CardTitle>비밀 메시지</CardTitle>
        {view.messages.map((m) => (
          <div key={m.topic} className={styles.message}>
            <Chip color="beige">{TOPIC_LABELS[m.topic]}</Chip>
            <span lang="zh-Hans" className={styles.messageHanzi}>
              {m.sentence.hanzi}
            </span>
            <span className={styles.messagePinyin}>{m.sentence.pinyin}</span>
          </div>
        ))}
      </Card>
      <Alert kind="info">날씨의 정도, 장소와 할 일, 교통수단을 차례대로 친구에게 말해 주세요.</Alert>
      <SceneSpacer />
      <SceneFooter>
        <Button wide disabled>
          금고 열기 (친구가 기록을 찾으면 열려요)
        </Button>
      </SceneFooter>
    </GameScene>
  );
}
