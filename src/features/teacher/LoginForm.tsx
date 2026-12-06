// 교사 로그인 (Figma T-01): 비밀번호 하나 (이메일 없음).
import { useState, type FormEvent } from 'react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { PICTURES, SCENES } from '../../content/images';
import { GAME_TITLE } from '../../content/labels';
import { saveTeacherToken, teacherApi } from '../../lib/teacherApi';
import styles from './Teacher.module.css';

export function LoginForm({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await teacherApi.login(password);
    setPending(false);
    if (result.ok) {
      saveTeacherToken(result.data.token);
      onLoggedIn();
    } else {
      setError(result.error.message);
    }
  };

  return (
    <div className={styles.login}>
      <form className={`${styles.loginCard} pop-in`} onSubmit={submit}>
        <img src={PICTURES.key} alt="" width={64} height={64} />
        <h1 className={styles.loginTitle}>{GAME_TITLE}</h1>
        <Chip color="green">교사용</Chip>
        <p>수업을 만들고 모둠 진행 상황을 관리해요.</p>
        <label className={styles.field}>
          교사 비밀번호
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <Alert kind="error">{error}</Alert>}
        <Button type="submit" wide loading={pending} disabled={password.length === 0}>
          로그인
        </Button>
        <p className={styles.muted}>학생은 선생님이 보여 주는 QR로 입장해요.</p>
      </form>
      <div className={styles.loginArt} style={{ backgroundImage: `url(${SCENES.entrance})` }} aria-hidden="true" />
    </div>
  );
}
