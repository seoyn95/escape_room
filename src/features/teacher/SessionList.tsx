// 최근 수업 목록 (Figma T-02 아래).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { SessionListItem } from '../../../shared/views';
import { teacherApi } from '../../lib/teacherApi';
import styles from './Teacher.module.css';

export function SessionList() {
  const [sessions, setSessions] = useState<SessionListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    teacherApi.listSessions().then((result) => {
      if (result.ok) setSessions(result.data);
      else setError(result.error.message);
    });
  }, []);

  return (
    <section className={`${styles.panel} rise-in`} aria-label="최근 수업">
      <h2 className={styles.panelTitle}>최근 수업</h2>
      {error && <p>{error}</p>}
      {sessions === null && !error && <p className={styles.muted}>불러오는 중…</p>}
      {sessions?.length === 0 && <p className={styles.muted}>아직 만든 수업이 없어요.</p>}
      <ul className={styles.sessionList}>
        {sessions?.map((s) => (
          <li key={s.sessionId}>
            <Link to={`/teacher/${s.sessionId}`}>{s.title}</Link>
            <span className={styles.muted}>{new Date(s.createdAt).toLocaleString('ko-KR')}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
