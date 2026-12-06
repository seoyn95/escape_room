// 비밀번호 입력 (Figma 2-14, 2-15, 3-09, 3-10, 5-08, 5-09, 명세 S-05).
// 친구가 정답을 맞히면 자동으로 열린다. 비밀번호는 이 화면에 오지 않는다.
import { useState } from 'react';
import { Alert } from '../../components/Alert';
import { Keypad } from '../../components/Keypad';
import { SceneSpacer } from '../../components/Scene';
import { LOCK_NAMES } from '../../content/labels';
import { useActionRunner } from '../../hooks/useActionRunner';
import { GameScene } from '../game/GameScene';
import { HintBox } from '../game/HintBox';
import type { ScreenProps } from '../game/types';
import styles from './Lock.module.css';

const SOLVED_BY_FRIEND = {
  M1: '친구가 편지를 복원했어요! 비밀번호를 받아 상자를 열어요.',
  M2: '친구가 장치를 작동시켰어요! 비밀번호를 받아 제어실 문을 열어요.',
  M3: '친구가 맞는 기록을 찾았어요! 비밀번호를 받아 금고를 열어요.',
} as const;

export function LockScreen({ view, send }: ScreenProps<'LOCK'>) {
  const [pin, setPin] = useState('');
  const { run, pending, feedback } = useActionRunner(send);
  const submit = async () => {
    if (pin.length === 3) await run({ type: 'SUBMIT_LOCK', pin });
  };

  return (
    <GameScene bg={LOCK_NAMES[view.mission].scene}>
      <SceneSpacer min={160} />
      {feedback?.tone === 'error' ? <Alert kind="error">{feedback.text}</Alert> : <Alert kind="success">{SOLVED_BY_FRIEND[view.mission]}</Alert>}
      <div className={styles.hint}>
        <HintBox hintAvailable={view.hintAvailable} hint={view.hint} target="lock" send={send} />
      </div>
      <Keypad value={pin} onChange={setPin} onSubmit={submit} submitting={pending} />
    </GameScene>
  );
}
