import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Chip } from '../components/Chip';
import { SCENES } from '../content/images';
import { GAME_TITLE } from '../content/labels';
import { JoinQr } from '../features/teacher/JoinQr';
import { LoginForm } from '../features/teacher/LoginForm';
import { TeacherShell } from '../features/teacher/TeacherShell';
import { formatDuration } from '../features/teacher/format';
import { getTeacherToken, teacherApi } from '../lib/teacherApi';
import styles from './Pages.module.css';

export function PresentPage() {
  const { sessionId = '' } = useParams();
  const [loggedIn, setLoggedIn] = useState(() => getTeacherToken() !== null);
  const [durationSec, setDurationSec] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loggedIn) return;
    teacherApi.state(sessionId).then((result) => {
      if (result.ok) setDurationSec(result.data.durationSec);
      else setError(result.error.message);
    });
  }, [loggedIn, sessionId]);

  if (!loggedIn) return <LoginForm onLoggedIn={() => setLoggedIn(true)} />;
  if (error) return <TeacherShell title="화면을 열 수 없어요">{error}</TeacherShell>;
  if (durationSec === null) return <TeacherShell title="불러오는 중…">{null}</TeacherShell>;

  const steps = ['QR을 찍고 모둠과 A팀 또는 B팀을 골라요.', '화면은 보여 주지 말고, 단서는 중국어로 말해요.', `문제 3개 중 2개를 풀면 탈출! 제한 시간 ${formatDuration(durationSec)}.`, '막히면 PASS는 모둠에 한 번, 두 팀이 동의해야 해요.'];
  return (
    <main className={styles.present} style={{ backgroundImage: `url(${SCENES.entrance})` }}>
      <div className={styles.veil} aria-hidden="true" />
      <section className={`${styles.presentCard} rise-in`}>
        <h1 className={styles.presentTitle}>🗝️ {GAME_TITLE}</h1>
        <p className={styles.presentLead}>친구와 중국어로 단서를 나눠 열쇠 2개를 모아 탈출해요!</p>
        <ol className={styles.steps}>
          {steps.map((s, i) => (
            <li key={s}>
              <span className={styles.stepNo}>{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        <Chip color="beige">같은 화면을 두 명이 쓰면 읽는 사람과 누르는 사람을 문제마다 바꿔요</Chip>
      </section>
      <section className={`${styles.presentQr} pop-in`}>
        <JoinQr sessionId={sessionId} size={1024} />
        <strong className={styles.presentQrTitle}>QR로 입장하세요!</strong>
      </section>
    </main>
  );
}
