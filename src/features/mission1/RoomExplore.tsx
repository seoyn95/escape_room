// M1 A팀 (Figma 2-01 ~ 2-06, 명세 S-03).
// 방 화면: 그림 위 조사 지점 + 아래 사물 목록 + 단서 보관함.
// 사물을 누르면 그 사물 그림 화면으로 바뀌고, "방으로 돌아가기"로 돌아온다.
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

  useEffect(() => {
    if (!showGuide) return;
    const timer = window.setTimeout(() => setDismissedGuide(guide), 3000);
    return () => window.clearTimeout(timer);
  }, [guide, showGuide]);

  const open = async (id: ObjectId) => {
    if (pending) return;
    setViewing(id);
    const object = view.objects.find((o) => o.id === id);
    // 상자는 단서가 없는 잠금장치라 서버에 묻지 않는다. 이미 조사한 사물도 다시 묻지 않는다.
    if (id !== 'chest' && !object?.examined) await run({ type: 'DISCOVER_OBJECT', objectId: id });
  };

  if (viewing) {
    const object = view.objects.find((o) => o.id === viewing)!;
    return <ObjectScene object={object} cluesFound={view.cluesFound} pending={pending} feedback={feedback} onBack={() => setViewing(null)} />;
  }

  return (
    <GameScene bg="room">
      <Hotspots objects={view.objects} onOpen={open} />
      <SceneSpacer min={340} />
      {showGuide && (
        allFound ? (
          <SpeechBubble title="단서 2개를 모두 찾았어요!">B팀 친구에게 두 단어를 중국어로 알려 주세요.</SpeechBubble>
        ) : (
          <SpeechBubble title="무엇이 숨어 있을까?">빛나는 물건을 눌러 조사해요. 단서는 2개!</SpeechBubble>
        )
      )}
      <div className={styles.list} role="group" aria-label="사물 목록 (그림이 안 보일 때)">
        {view.objects.map((o) => (
          <Button key={o.id} variant="secondary" size="small" onClick={() => open(o.id)}>
            {OBJECT_LABELS[o.id].name}
            {o.examined && o.id !== 'chest' ? ' ✓' : ''}
          </Button>
        ))}
      </div>
      <ClueBox objects={view.objects} cluesFound={view.cluesFound} />
      {allFound && (
        <Button wide disabled>
          상자 열기 (친구가 편지를 복원하면 열려요)
        </Button>
      )}
    </GameScene>
  );
}

/** 방 그림 위 조사 지점. 그림 속 물건 자리에 맞춰 놓는다 */
function Hotspots({ objects, onOpen }: { objects: ObjectView[]; onOpen: (id: ObjectId) => void }) {
  const { ref, rect } = useCoverRect<HTMLDivElement>(SCENE_ASPECT);
  return (
    <div ref={ref} className={styles.layer} role="group" aria-label="방 그림">
      {rect &&
        objects.filter((o) => o.id !== 'chest').map((o, i) => {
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

/** 사물 하나를 가까이 본 화면 (Figma 2-02, 2-03, 2-04, 2-06) */
function ObjectScene({ object, cluesFound, pending, feedback, onBack }: ObjectSceneProps) {
  const result = object.result;
  const clue = result?.kind === 'clue' ? TOKENS[result.token] : null;
  return (
    <GameScene bg={OBJECT_LABELS[object.id].scene}>
      <SceneSpacer />
      {object.id === 'chest' && <SpeechBubble title={EMPTY_OBJECT_TITLES.chest}>B팀 친구가 편지를 복원하면 세 자리 비밀번호를 알려 줄 거예요.</SpeechBubble>}
      {object.id !== 'chest' && !result && <SpeechBubble title={pending ? '살펴보는 중…' : '다시 눌러 주세요'} />}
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
