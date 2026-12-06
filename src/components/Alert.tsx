// 알림 띠 (Figma UI/알림 띠): 오류(빨강 !), 성공(초록 ✓), 정보(크림 i).
// 오류는 나타날 때 좌우로 흔들린다 (명세 9.4절).
import type { ReactNode } from 'react';
import styles from './Alert.module.css';

const MARKS = { error: '!', success: '✓', info: 'i' } as const;

interface AlertProps {
  kind?: keyof typeof MARKS;
  children: ReactNode;
}

export function Alert({ kind = 'info', children }: AlertProps) {
  return (
    <div className={`${styles.alert} ${styles[kind]} ${kind === 'error' ? 'shake' : 'rise-in'}`} role={kind === 'error' ? 'alert' : 'status'}>
      <span className={styles.icon} aria-hidden="true">
        {MARKS[kind]}
      </span>
      <div className={styles.text}>{children}</div>
    </div>
  );
}
