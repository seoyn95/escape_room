// M2 A팀 제어 장치 (Figma 3-04 ~ 3-07, 명세 S-08).
// 친구가 불러 주는 교통수단 순서대로 骑 또는 坐를 넣는다. 어느 칸이 틀렸는지는 알려 주지 않는다.
import { useState } from 'react';
import type { Verb } from '../../../shared/types';
import { M2_VEHICLES, VERB_TEXT } from '../../../shared/vocabulary';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card, CardHeader } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { SceneFooter, SceneSpacer } from '../../components/Scene';
import { useActionRunner } from '../../hooks/useActionRunner';
import { GameScene } from '../game/GameScene';
import { HintBox } from '../game/HintBox';
import type { ScreenProps } from '../game/types';
import styles from './Mission2.module.css';

const SLOT_COUNT = M2_VEHICLES.length;

export function ControlPanel({ view, send }: ScreenProps<'M2_PANEL'>) {
  const [verbs, setVerbs] = useState<Verb[]>([]);
  const { run, pending, feedback } = useActionRunner(send);
  const add = (verb: Verb) => {
    if (verbs.length < SLOT_COUNT) setVerbs([...verbs, verb]);
  };
  const canSubmit = verbs.length === SLOT_COUNT && view.gateOpen && !pending;

  let alert = (
    <Alert kind="info">
      친구가 1번부터 읽어 줄 거예요. 잘 들어요.
      <br />
      읽어주는 교통수단에 적절한 동사를 고르세요
    </Alert>
  );
  if (feedback) alert = <Alert kind={feedback.tone === 'error' ? 'error' : 'success'}>{feedback.text}</Alert>;
  else if (!view.gateOpen) alert = <Alert kind="info">친구가 이동 기록을 펼칠 때까지 기다려요.</Alert>;
  else if (verbs.length === SLOT_COUNT) alert = <Alert kind="success">세 칸을 모두 채웠어요. 장치를 작동해 보세요!</Alert>;
  else if (verbs.length > 0) alert = <Alert kind="info">친구의 말을 듣고 차례대로 넣어요.</Alert>;

  return (
    <GameScene bg="workshop">
      <Card tone="device" gap="normal" label="교통수단 제어 장치">
        <CardHeader title="교통수단 제어 장치" right={<Chip color={verbs.length === SLOT_COUNT ? 'green' : 'beige'}>입력 {verbs.length}/{SLOT_COUNT}</Chip>} />
        <ol className={styles.screen} aria-label="입력 칸">
          {Array.from({ length: SLOT_COUNT }, (_, index) => {
            const verb = verbs[index];
            return (
              <li key={index} className={`${styles.slot} ${verb ? styles.slotFilled : ''}`}>
                <span className={styles.slotNumber}>{index + 1}</span>
                {verb ? (
                  <span lang="zh-Hans" className={`${styles.slotVerb} pop-in`}>
                    {VERB_TEXT[verb].hanzi}
                  </span>
                ) : (
                  <span className={styles.slotEmpty}>?</span>
                )}
              </li>
            );
          })}
        </ol>
        <div className={styles.verbs}>
          {(['RIDE', 'SIT'] as const).map((verb) => (
            <button key={verb} type="button" className={styles.verb} disabled={verbs.length >= SLOT_COUNT} onClick={() => add(verb)}>
              <span lang="zh-Hans" className={styles.verbHanzi}>
                {VERB_TEXT[verb].hanzi}
              </span>
              <span className={styles.verbPinyin}>{VERB_TEXT[verb].pinyin}</span>
            </button>
          ))}
        </div>
        <div className={styles.tools}>
          <Button variant="secondary" size="small" disabled={verbs.length === 0} onClick={() => setVerbs(verbs.slice(0, -1))}>
            한 칸 지우기
          </Button>
          <Button variant="secondary" size="small" disabled={verbs.length === 0} onClick={() => setVerbs([])}>
            전체 지우기
          </Button>
        </div>
      </Card>
      {alert}
      <HintBox hintAvailable={view.hintAvailable} hint={view.hint} target="puzzle" send={send} />
      <SceneSpacer />
      <SceneFooter>
        <Button wide loading={pending} disabled={!canSubmit} onClick={() => run({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M2', verbs } })}>
          장치 작동
        </Button>
      </SceneFooter>
    </GameScene>
  );
}
