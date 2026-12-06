import type { ReactNode } from 'react';
import { SCENES, type SceneName } from '../content/images';
import styles from './Scene.module.css';

interface SceneProps {
  bg?: SceneName | null;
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

export function SceneSpacer({ min = 0 }: { min?: number }) {
  return <div className={styles.spacer} style={{ minHeight: min }} aria-hidden="true" />;
}

export function SceneFooter({ children }: { children: ReactNode }) {
  return <div className={styles.footer}>{children}</div>;
}
