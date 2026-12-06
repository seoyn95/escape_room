// 말풍선 안내 (Figma UI/말풍선 안내): 둥근 제목 + 내용, 위쪽 말꼬리.
import type { ReactNode } from 'react';
import styles from './SpeechBubble.module.css';

interface SpeechBubbleProps {
  title: ReactNode;
  children?: ReactNode;
  tail?: boolean;
  delay?: number;
}

export function SpeechBubble({ title, children, tail = true, delay = 0.15 }: SpeechBubbleProps) {
  return (
    <section className={`${styles.bubble} rise-in`} style={{ animationDelay: `${delay}s` }}>
      {tail && (
        <svg className={styles.tail} width="26" height="14" viewBox="0 0 26 14" aria-hidden="true">
          <path d="M0 14 C8 12 11 6 13 0 C15 6 18 12 26 14 Z" fill="currentColor" />
        </svg>
      )}
      <h2 className={styles.title}>{title}</h2>
      {children && <p className={styles.body}>{children}</p>}
    </section>
  );
}
