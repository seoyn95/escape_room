// M1 B팀 편지 복원 (Figma 2-07 ~ 2-12, 명세 S-04).
// 친구가 말해 준 두 단어를 "我们去 [ ] [ ] 。" 빈칸에 순서대로 놓는다.
// 첫 번째로 누른 카드가 1번 빈칸, 두 번째가 2번 빈칸. 빈칸을 누르면 그 카드가 빠진다.
import { useState } from 'react';
import type { TokenId } from '../../../shared/types';
import type { CandidateView } from '../../../shared/views';
import { PLACE_ACTION_LABEL, TOKENS } from '../../../shared/vocabulary';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card, CardHeader } from '../../components/Card';
import { Chip, type ChipColor } from '../../components/Chip';
import { SceneFooter, SceneSpacer } from '../../components/Scene';
import { useActionRunner } from '../../hooks/useActionRunner';
import { GameScene } from '../game/GameScene';
import { HintBox } from '../game/HintBox';
import type { ScreenProps } from '../game/types';
import { WordTile } from './WordTile';
import styles from './LetterBuilder.module.css';

const CLUE_CHIP: ChipColor[] = ['gray', 'orange', 'green'];
const PLACE_ACTION_PAIRS = Object.entries(PLACE_ACTION_LABEL);

export function LetterBuilder({ view, send }: ScreenProps<'M1_BUILD'>) {
  const [picked, setPicked] = useState<TokenId[]>([]);
  const { run, pending, feedback } = useActionRunner(send);

  const pick = (token: TokenId) => {
    if (picked.length < 2 && !picked.includes(token)) setPicked([...picked, token]);
  };
  const removeAt = (index: number) => setPicked(picked.filter((_, i) => i !== index));
  const canSubmit = picked.length === 2 && view.gateOpen && !pending;
  const wordGroups = new Map<string, CandidateView[]>();
  for (const candidate of view.candidates) {
    const pair = PLACE_ACTION_PAIRS.find(([place, { actionId }]) => candidate.id === place || candidate.id === actionId);
    const key = pair?.[0] ?? candidate.id;
    const group = wordGroups.get(key);
    if (group) group.push(candidate);
    else wordGroups.set(key, [candidate]);
  }

  return (
    <GameScene bg="letterDesk">
      <Card tone="paper" gap="normal" label="손상된 비밀 편지">
        <CardHeader title="손상된 비밀 편지" right={<Chip color={CLUE_CHIP[view.cluesFound] ?? 'green'}>단서 {view.cluesFound}/2</Chip>} />
        <div className={styles.sentence}>
          <span lang="zh-Hans" className={styles.fixed}>
            我们去
          </span>
          <Blank index={0} token={picked[0]} onRemove={removeAt} />
          {/* 마침표가 혼자 다음 줄로 넘어가지 않도록 두 번째 빈칸과 묶는다 */}
          <span className={styles.keepTogether}>
            <Blank index={1} token={picked[1]} onRemove={removeAt} />
            <span lang="zh-Hans" className={styles.fixed}>
              。
            </span>
          </span>
        </div>
        <p className={styles.help}>말해주는 단어 두가지를 적절하게 조합해주세요</p>
      </Card>

      <div className={styles.wordGroups} role="group" aria-label="단어 카드">
        {Array.from(wordGroups, ([key, group]) => (
          <div key={key} className={styles.wordGroup}>
            {group.map((candidate) => {
              const index = picked.indexOf(candidate.id);
              return (
                <WordTile
                  key={candidate.id}
                  token={candidate.id}
                  order={index >= 0 ? index + 1 : null}
                  hintCategory={candidate.category}
                  disabled={index >= 0 || picked.length >= 2}
                  onClick={() => pick(candidate.id)}
                />
              );
            })}
          </div>
        ))}
      </div>

      <div>
        <Button variant="secondary" size="small" onClick={() => setPicked([])} disabled={picked.length === 0}>
          전체 지우기
        </Button>
      </div>

      <StatusAlert gateOpen={view.gateOpen} cluesFound={view.cluesFound} count={picked.length} feedback={feedback} />
      <HintBox hintAvailable={view.hintAvailable} hint={view.hint} target="puzzle" send={send} />

      <SceneSpacer />
      <SceneFooter>
        <Button wide loading={pending} disabled={!canSubmit} onClick={() => run({ type: 'SUBMIT_PUZZLE', answer: { kind: 'M1', tokens: picked } })}>
          편지 복원하기
        </Button>
      </SceneFooter>
    </GameScene>
  );
}

/** 지금 상황에 맞는 안내 하나 (Figma 2-07 ~ 2-11) */
function StatusAlert({ gateOpen, cluesFound, count, feedback }: { gateOpen: boolean; cluesFound: number; count: number; feedback: ReturnType<typeof useActionRunner>['feedback'] }) {
  if (feedback) return <Alert kind={feedback.tone === 'error' ? 'error' : 'success'}>{feedback.text}</Alert>;
  if (!gateOpen) return <Alert kind="info">친구가 단서를 찾고 있어요 ({cluesFound}/2). 친구의 말을 잘 들어요.</Alert>;
  if (count === 1) return <Alert kind="info">한 단어를 더 골라요.</Alert>;
  if (count === 2) return <Alert kind="success">친구가 단서를 모두 찾았어요. 편지를 복원해 보세요!</Alert>;
  return <Alert kind="info">친구가 단서를 모두 찾았어요. 들은 순서대로 카드를 골라요.</Alert>;
}

/** 편지의 빈칸 하나. 카드가 들어 있으면 눌러서 뺄 수 있다. */
function Blank({ index, token, onRemove }: { index: number; token: TokenId | undefined; onRemove: (index: number) => void }) {
  return (
    <button
      type="button"
      className={`${styles.blank} ${token ? styles.filled : ''}`}
      onClick={() => token && onRemove(index)}
      disabled={!token}
      aria-label={token ? `${index + 1}번 빈칸 ${TOKENS[token].hanzi}, 눌러서 빼기` : `${index + 1}번 빈칸 비어 있음`}
    >
      {token ? (
        <>
          <span lang="zh-Hans" className={styles.blankHanzi}>
            {TOKENS[token].hanzi}
          </span>
          <span className={styles.blankPinyin}>{TOKENS[token].pinyin}</span>
        </>
      ) : (
        <span className={styles.blankEmpty}>{index + 1}</span>
      )}
    </button>
  );
}
