// 학생 화면 틀: 화면 전체에 배경 그림을 깔고, 그 위에 카드와 말풍선을 위에서 아래로 쌓는다.
// 가운데를 비워 그림이 보이게 하려면 <SceneSpacer />를 넣는다.
import type { ReactNode } from 'react';
import { SCENES, type SceneName } from '../content/images';
import styles from './Scene.module.css';

interface SceneProps {
  bg?: SceneName | null;
  /** 배경을 어둡게 (0~1) */
  dim?: number;
  children: ReactNode;
}

export function Scene({ bg = null, dim = 0, children }: SceneProps) {
  return (
    <div className={styles.outer}>
      <main className={styles.scene} style={bg ? { backgroundImage: `url(${SCENES[bg]})` } : undefined}>
        {dim > 0 && <div className={styles.dim} style={{ opacity: dim }} aria-hidden="true" />}
        <div className={styles.content}>{children}</div>
      </main>
    </div>
  );
}

/** 남는 세로 공간을 채워 아래 내용을 화면 아래로 민다 (그림이 보이는 자리) */
export function SceneSpacer({ min = 0 }: { min?: number }) {
  return <div className={styles.spacer} style={{ minHeight: min }} aria-hidden="true" />;
}

/** 화면 맨 아래 버튼 자리 */
export function SceneFooter({ children }: { children: ReactNode }) {
  return <div className={styles.footer}>{children}</div>;
}
