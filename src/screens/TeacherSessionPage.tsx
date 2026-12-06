// /teacher/:sessionId  교사 수업 관제 (T-04 ~ T-09). 2초마다 모둠 상태를 새로 가져온다.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Dashboard } from '../features/teacher/Dashboard';
import { LoginForm } from '../features/teacher/LoginForm';
import { TeacherShell } from '../features/teacher/TeacherShell';
import { useTeacherState } from '../hooks/useTeacherState';
import { getTeacherToken, saveTeacherToken } from '../lib/teacherApi';

export function TeacherSessionPage() {
  const { sessionId = '' } = useParams();
  const [loggedIn, setLoggedIn] = useState(() => getTeacherToken() !== null);
  if (!loggedIn) return <LoginForm onLoggedIn={() => setLoggedIn(true)} />;
  return <SessionMonitor sessionId={sessionId} onAuthLost={() => setLoggedIn(false)} />;
}

function SessionMonitor({ sessionId, onAuthLost }: { sessionId: string; onAuthLost: () => void }) {
  const { data, error, refresh } = useTeacherState(sessionId);

  useEffect(() => {
    if (error?.code === 'AUTH_REQUIRED') {
      saveTeacherToken(null);
      onAuthLost();
    }
  }, [error, onAuthLost]);

  if (error?.code === 'SESSION_NOT_FOUND') {
    return (
      <TeacherShell title="수업을 찾을 수 없어요">
        <Link to="/teacher">교사 첫 화면으로</Link>
      </TeacherShell>
    );
  }
  if (!data) {
    return <TeacherShell title="불러오는 중…">{error && <p>{error.message}</p>}</TeacherShell>;
  }
  return <Dashboard session={data} refresh={refresh} />;
}
