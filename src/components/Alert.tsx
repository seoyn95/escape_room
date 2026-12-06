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
