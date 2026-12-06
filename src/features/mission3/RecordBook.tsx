// M3 B팀 비밀 약속 장부 (Figma 5-04 ~ 5-06, 명세 S-10).
// 친구가 말해 준 내용과 똑같은 기록을 세 개 중에서 고르고, 확인 버튼으로 제출한다 (자동 제출 없음).
import { useState } from 'react';
import type { RecordId } from '../../../shared/types';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card, CardTitle } from '../../components/Card';
import { SceneFooter, SceneSpacer } from '../../components/Scene';
import { useActionRunner } from '../../hooks/useActionRunner';
import { GameScene } from '../game/GameScene';
import { HintBox } from '../game/HintBox';
import type { ScreenProps } from '../game/types';
import { RecordCard } from './RecordCard';
import styles from './Mission3.module.css';

export function RecordBook({ view, send }: ScreenProps<'M3_LEDGER'>) {
  const [selected, setSelected] = useState<RecordId | null>(null);
  const { run, pending, feedback } = useActionRunner(send);
  const canSubmit = selected !== null && view.gateOpen && !pending;

  let alert = <Alert kind="info">친구가 메시지를 확인하고 있어요. 잘 들어 봐요!</Alert>;
  if (feedback) alert = <Alert kind={feedback.tone === 'error' ? 'error' : 'success'}>{feedback.text}</Alert>;
  else if (view.gateOpen) alert = <Alert kind="info">친구의 메시지와 같은 기록이면 확인을 눌러요.</Alert>;

  return (
    <GameScene bg="recordRoom">
      <Card gap="small" label="비밀 약속 장부">
        <CardTitle>비밀 약속 장부</CardTitle>
        <div className={styles.records} role="radiogroup" aria-label="약속 기록">
          {view.records.map((record) => (
            <button key={record.id} type="button" role="radio" aria-checked={selected === record.id} className={styles.recordButton} onClick={() => setSelected(record.id)}>
              <RecordCard record={record} selected={selected === record.id} />
            </button>
          ))}
        </div>
      </Card>
      {alert}
      <HintBox hintAvailable={view.hintAvailable} hint={view.hint} target="puzzle" send={send} />
      <SceneSpacer />
      <SceneFooter>
        <Button wide loading={pending} disabled={!canSubmit} onClick={() => selected && run({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M3', recordId: selected } })}>
          기록 확인하기
        </Button>
      </SceneFooter>
    </GameScene>
  );
}
