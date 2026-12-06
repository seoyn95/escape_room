import { useEffect, useState } from 'react';
import type { ObjectId } from '../../../shared/types';
import type { ObjectView } from '../../../shared/views';
import { TOKENS } from '../../../shared/vocabulary';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { SceneFooter, SceneSpacer } from '../../components/Scene';
import { SpeechBubble } from '../../components/SpeechBubble';
import { SCENE_ASPECT } from '../../content/images';
import { EMPTY_OBJECT_TITLES, OBJECT_LABELS } from '../../content/labels';
import { ROOM_OBJECT_POSITIONS } from '../../content/roomLayout';
import { useActionRunner, type Feedback } from '../../hooks/useActionRunner';
import { useCoverRect } from '../../hooks/useCoverRect';
import { GameScene } from '../game/GameScene';
import type { ScreenProps, ViewOf } from '../game/types';
import styles from './RoomExplore.module.css';

export function RoomExplore({ view, send }: ScreenProps<'M1_EXPLORE'>) {
  const [viewing, setViewing] = useState<ObjectId | null>(null);
  const [dismissedGuide, setDismissedGuide] = useState<'explore' | 'allFound' | null>(null);
  const { run, pending, feedback } = useActionRunner(send);
  const allFound = view.cluesFound === 2;
  const guide = allFound ? 'allFound' : 'explore';
  const showGuide = viewing === null && dismissedGuide !== guide;
  const searchableObjects = view.objects.filter((object) => object.id !== 'chest');

  useEffect(() => {
    if (!showGuide) return;
    const timer = window.setTimeout(() => setDismissedGuide(guide), 3000);
    return () => window.clearTimeout(timer);
  }, [guide, showGuide]);

  const open = async (id: ObjectId) => {
    const object = searchableObjects.find((o) => o.id === id);
    if (pending || !object) return;
    setViewing(id);
    if (!object.examined) await run({ type: 'DISCOVER_OBJECT', objectId: id });
  };

  const viewedObject = searchableObjects.find((o) => o.id === viewing);
  if (viewedObject) {
    return <ObjectScene object={viewedObject} cluesFound={view.cluesFound} pending={pending} feedback={feedback} onBack={() => setViewing(null)} />;
  }

  return (
    <GameScene bg="room">
      <Hotspots objects={searchableObjects} onOpen={open} />
      <SceneSpacer min={340} />
      {showGuide && (
        allFound ? (
          <SpeechBubble title="단서 2개를 모두 찾았어요!">B팀 친구에게 두 단어를 중국어로 알려 주세요.</SpeechBubble>
        ) : (
          <SpeechBubble title="무엇이 숨어 있을까?">빛나는 물건을 눌러 조사해요. 단서는 2개!</SpeechBubble>
        )
      )}
      <div className={styles.list} role="group" aria-label="사물 목록 (그림이 안 보일 때)">
        {searchableObjects.map((o) => (
          <Button key={o.id} variant="secondary" size="small" onClick={() => open(o.id)}>
            {OBJECT_LABELS[o.id].name}
            {o.examined ? ' ✓' : ''}
          </Button>
        ))}
      </div>
      <ClueBox objects={searchableObjects} cluesFound={view.cluesFound} />
    </GameScene>
  );
}

function Hotspots({ objects, onOpen }: { objects: ObjectView[]; onOpen: (id: ObjectId) => void }) {
  const { ref, rect } = useCoverRect<HTMLDivElement>(SCENE_ASPECT);
  return (
    <div ref={ref} className={styles.layer} role="group" aria-label="방 그림">
      {rect &&
        objects.map((o, i) => {
          const pos = ROOM_OBJECT_POSITIONS[o.id];
          const done = o.examined;
          return (
            <button
              key={o.id}
              type="button"
              className={styles.spot}
              style={{ left: rect.left + (rect.width * pos.x) / 100, top: rect.top + (rect.height * pos.y) / 100 }}
              onClick={() => onOpen(o.id)}
              aria-label={`${OBJECT_LABELS[o.id].name} 조사하기`}
            >
              <span className={`${styles.circle} ${done ? styles.done : styles.fresh}`} style={done ? undefined : { animationDelay: `${0.3 + i * 0.2}s` }} aria-hidden="true">
                {done ? '✓' : '+'}
              </span>
              <span className={styles.label} aria-hidden="true">
                {OBJECT_LABELS[o.id].name}
              </span>
            </button>
          );
        })}
    </div>
  );
}

function ClueBox({ objects, cluesFound }: { objects: ObjectView[]; cluesFound: number }) {
  const clues = objects.flatMap((o) => (o.result?.kind === 'clue' ? [TOKENS[o.result.token]] : []));
  return (
    <section className={`${styles.clueBox} rise-in`} aria-label={`단서 보관함 ${cluesFound}/2`}>
      <div className={styles.clueLabel}>
        <span className={styles.clueTitle}>단서</span>
        <span className={styles.clueCount}>보관함 {cluesFound}/2</span>
      </div>
      {[0, 1].map((i) => {
        const word = clues[i];
        return (
          <div key={i} className={`${styles.slot} ${word ? styles.slotFilled : ''}`}>
            {word ? (
              <>
                <span lang="zh-Hans" className={styles.slotHanzi}>
                  {word.hanzi}
                </span>
                <span className={styles.slotPinyin}>{word.pinyin}</span>
              </>
            ) : (
              <span className={styles.slotEmpty}>?</span>
            )}
          </div>
        );
      })}
    </section>
  );
}

interface ObjectSceneProps {
  object: ViewOf<'M1_EXPLORE'>['objects'][number];
  cluesFound: number;
  pending: boolean;
  feedback: Feedback | null;
  onBack: () => void;
}

function ObjectScene({ object, cluesFound, pending, feedback, onBack }: ObjectSceneProps) {
  const result = object.result;
  const clue = result?.kind === 'clue' ? TOKENS[result.token] : null;
  return (
    <GameScene bg={OBJECT_LABELS[object.id].scene}>
      <SceneSpacer />
      {!result && <SpeechBubble title={pending ? '살펴보는 중…' : '다시 눌러 주세요'} />}
      {result?.kind === 'none' && <SpeechBubble title={EMPTY_OBJECT_TITLES[object.id]}>다른 물건을 조사해 보세요.</SpeechBubble>}
      {clue && (
        <Card center gap="small">
          <Chip color="orange">단서 발견! ({cluesFound}/2)</Chip>
          <span lang="zh-Hans" className={`${styles.bigHanzi} pop-in`} style={{ animationDelay: '0.2s' }}>
            {clue.hanzi}
          </span>
          <span className={styles.bigPinyin}>{clue.pinyin}</span>
          <hr className={styles.line} />
          <p className={styles.tell}>
            친구에게 중국어로 말해 주세요.
            <br />
            화면은 보여 주지 마세요!
          </p>
        </Card>
      )}
      {feedback?.tone === 'error' && <Alert kind="error">{feedback.text}</Alert>}
      <SceneSpacer min={24} />
      <SceneFooter>
        <Button variant={clue ? 'primary' : 'secondary'} wide onClick={onBack}>
          방으로 돌아가기
        </Button>
      </SceneFooter>
    </GameScene>
  );
}
