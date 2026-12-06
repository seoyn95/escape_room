// 둥근 카드. tone: cream(기본), paper(편지), device(제어 장치), white(카드 안의 칸).
import type { CSSProperties, ReactNode } from 'react';
import styles from './Card.module.css';

interface CardProps {
  tone?: 'cream' | 'paper' | 'device' | 'white';
  center?: boolean;
  gap?: 'small' | 'normal' | 'large';
  /** 화면에 들어올 때의 움직임. 순서대로 조금씩 늦게 나오게 delay를 준다 */
  motion?: 'rise' | 'pop' | 'none';
  delay?: number;
  className?: string;
  label?: string;
  children: ReactNode;
}

export function Card({ tone = 'cream', center = false, gap = 'normal', motion = 'rise', delay = 0, className, label, children }: CardProps) {
  const classes = [styles.card, styles[tone], styles[gap], center ? styles.center : '', motion === 'rise' ? 'rise-in' : motion === 'pop' ? 'pop-in' : '', className ?? '']
    .filter(Boolean)
    .join(' ');
  const style: CSSProperties | undefined = delay ? { animationDelay: `${delay}s` } : undefined;
  return (
    <section className={classes} style={style} aria-label={label}>
      {children}
    </section>
  );
}

/** 카드 안의 제목 (둥근 글꼴) */
export function CardTitle({ children, size = 'normal' }: { children: ReactNode; size?: 'normal' | 'big' | 'huge' }) {
  return <h2 className={`${styles.title} ${styles[`title_${size}`]}`}>{children}</h2>;
}

/** 제목과 오른쪽 칩을 한 줄에 */
export function CardHeader({ title, right }: { title: ReactNode; right?: ReactNode }) {
  return (
    <div className={styles.header}>
      <CardTitle>{title}</CardTitle>
      {right}
    </div>
  );
}
