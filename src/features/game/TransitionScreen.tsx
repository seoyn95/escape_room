// 전환 화면 (Figma 1-06, 2-16, 3-01, 3-11, 3-12, 4-04, 5-01, 5-10).
import { Button } from '../../components/Button';
import { Card, CardTitle } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { ModalIcon } from '../../components/Modal';
import { SceneFooter, SceneSpacer } from '../../components/Scene';
import { PICTURES } from '../../content/images';
import { GameScene } from './GameScene';
import type { TransitionKind } from './useTransitions';
import styles from './TransitionScreen.module.css';

export function TransitionScreen({ kind, onDone }: { kind: TransitionKind; onDone: () => void }) {
  switch (kind) {
    case 'start':
      return (
        <GameScene bg="doorOpen">
          <SceneSpacer />
          <Card center motion="pop">
            <CardTitle size="huge">탐험 시작!</CardTitle>
            <p className={styles.strong}>문제 3개 중 2개를 풀어 열쇠 2개를 모으면 탈출 성공이에요.</p>
            <div className={styles.chips}>
              <Chip color="beige">① 편지</Chip>
              <Chip color="beige">② 제어실</Chip>
              <Chip color="beige">③ 기록</Chip>
            </div>
            <p className={styles.muted}>막히면 PASS를 모둠에 한 번만 쓸 수 있어요.</p>
          </Card>
        </GameScene>
      );
    case 'key1':
    case 'key1AfterPass':
      return (
        <GameScene bg="keyScene">
          <SceneSpacer />
          <Card center motion="rise">
            <img src={PICTURES.openChest} alt="열린 상자와 열쇠" className={`${styles.chest} pop-in`} style={{ animationDelay: '0.35s' }} />
            <CardTitle size="huge">열쇠 획득!</CardTitle>
            <Chip color="orange">열쇠 1/2</Chip>
            <p className={styles.strong}>{kind === 'key1' ? '하나만 더 모으면 탈출이에요!' : 'PASS를 이미 썼으니, 마지막 기록실에서 열쇠 하나를 더 찾아요.'}</p>
          </Card>
          <SceneSpacer />
        </GameScene>
      );
    case 'key2':
      return (
        <GameScene bg="exit">
          <SceneSpacer />
          <Card center motion="rise">
            <div className={styles.keys}>
              <img src={PICTURES.key} alt="" className={styles.hop} style={{ animationDelay: '0.4s' }} />
              <img src={PICTURES.key} alt="" className={styles.hop} style={{ animationDelay: '0.58s' }} />
            </div>
            <CardTitle size="big">열쇠 2개를 모두 모았어요!</CardTitle>
            <p className={styles.strong}>숲속으로 나가는 문이 열려요.</p>
          </Card>
        </GameScene>
      );
    case 'passDone':
      return (
        <GameScene bg="room">
          <SceneSpacer />
          <Card center motion="pop">
            <ModalIcon mark="✓" tone="green" />
            <CardTitle size="big">PASS 사용 완료</CardTitle>
            <p className={styles.strong}>
              이번 미션은 건너뛰었어요.
              <br />
              다음 미션으로 이동해요.
            </p>
          </Card>
          <SceneSpacer />
        </GameScene>
      );
    case 'roleSwap':
      return (
        <GameScene bg="workshop">
          <SceneSpacer />
          <Card center motion="rise">
            <img src={PICTURES.device} alt="교통수단 제어 장치" className={styles.picture} />
            <CardTitle size="huge">역할 교대!</CardTitle>
            <p className={styles.strong}>
              이번에는 B팀이 이동 기록을 읽어 주고,
              <br />
              A팀이 장치를 조작해요.
            </p>
            <div className={styles.chips}>
              <Chip color="orange">B팀: 이동 기록 읽기</Chip>
              <Chip color="green">A팀: 장치 조작</Chip>
            </div>
          </Card>
          <SceneSpacer />
          <SceneFooter>
            <Button wide onClick={onDone}>
              확인
            </Button>
          </SceneFooter>
        </GameScene>
      );
    case 'lastRoom':
      return (
        <GameScene bg="recordRoom">
          <SceneSpacer />
          <Card center motion="rise">
            <img src={PICTURES.radio} alt="수신기" className={styles.picture} />
            <CardTitle size="big">마지막 비밀 기록실</CardTitle>
            <p className={styles.strong}>
              열쇠 1개만 더 찾으면 탈출이에요!
              <br />
              A팀은 메시지를 받고, B팀은 장부에서 같은 기록을 찾아요.
            </p>
            <div className={styles.chips}>
              <Chip color="green">A팀: 메시지 수신</Chip>
              <Chip color="orange">B팀: 장부 대조</Chip>
            </div>
          </Card>
          <SceneSpacer />
          <SceneFooter>
            <Button wide onClick={onDone}>
              확인
            </Button>
          </SceneFooter>
        </GameScene>
      );
  }
}
