// 상태를 보여 주는 작은 알약 (Figma UI/칩).
import type { ReactNode } from 'react';
import styles from './Chip.module.css';

export type ChipColor = 'green' | 'beige' | 'gray' | 'orange' | 'red';

export function Chip({ color = 'green', children }: { color?: ChipColor; children: ReactNode }) {
  return <span className={`${styles.chip} ${styles[color]}`}>{children}</span>;
}
