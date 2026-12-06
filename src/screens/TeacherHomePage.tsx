// /teacher  교사 첫 화면: 로그인(T-01) → 새 수업 만들기와 최근 수업(T-02).
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { CreateSessionForm } from '../features/teacher/CreateSessionForm';
import { LoginForm } from '../features/teacher/LoginForm';
import { SessionList } from '../features/teacher/SessionList';
import { TeacherShell } from '../features/teacher/TeacherShell';
import { getTeacherToken, saveTeacherToken } from '../lib/teacherApi';

export function TeacherHomePage() {
  const navigate = useNavigate();
  const [loggedIn, setLoggedIn] = useState(() => getTeacherToken() !== null);

  if (!loggedIn) return <LoginForm onLoggedIn={() => setLoggedIn(true)} />;
  return (
    <TeacherShell
      title="새 수업 만들기"
      sub="모둠 수와 제한 시간을 정해요."
      right={
        <Button
          size="small"
          variant="secondary"
          onClick={() => {
            saveTeacherToken(null);
            setLoggedIn(false);
          }}
        >
          로그아웃
        </Button>
      }
    >
      <CreateSessionForm onCreated={(sessionId) => navigate(`/teacher/${sessionId}`)} />
      <SessionList />
    </TeacherShell>
  );
}
