// 교사 화면 틀 (Figma T-02 ~ T-09): 위쪽 머리글(로고, 화면 제목, 오른쪽 버튼) + 본문.
import type { ReactNode } from 'react';
import { PICTURES } from '../../content/images';
import { GAME_TITLE } from '../../content/labels';
import styles from './Teacher.module.css';

interface TeacherShellProps {
  title: string;
  sub?: string;
  right?: ReactNode;
  children: ReactNode;
}

export function TeacherShell({ title, sub, right, children }: TeacherShellProps) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <img src={PICTURES.key} alt="" width={40} height={40} />
        <div className={styles.logo}>
          <strong>{GAME_TITLE}</strong>
          <span>9과 2차시 교사용</span>
        </div>
        <div className={styles.headTitle}>
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        <div className={styles.headRight}>{right}</div>
      </header>
      <main className={styles.body}>{children}</main>
    </div>
  );
}

/** 요약 숫자 카드 (남은 시간, 탈출 성공 등) */
export function StatCard({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <section className={`${styles.stat} rise-in`} aria-label={label}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
      {note && <span className={styles.statNote}>{note}</span>}
    </section>
  );
}
