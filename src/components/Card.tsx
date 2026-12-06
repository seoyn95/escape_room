import type { CSSProperties, ReactNode } from 'react';
import styles from './Card.module.css';

interface CardProps {
  tone?: 'cream' | 'paper' | 'device' | 'white';
  center?: boolean;
  gap?: 'small' | 'normal' | 'large';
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

export function CardTitle({ children, size = 'normal' }: { children: ReactNode; size?: 'normal' | 'big' | 'huge' }) {
  return <h2 className={`${styles.title} ${styles[`title_${size}`]}`}>{children}</h2>;
}

export function CardHeader({ title, right }: { title: ReactNode; right?: ReactNode }) {
  return (
    <div className={styles.header}>
      <CardTitle>{title}</CardTitle>
      {right}
    </div>
  );
}
