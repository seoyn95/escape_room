// 새 수업 만들기 (Figma T-02): 수업 이름, 모둠 수(1~5), 제한 시간(3분~6분, 30초 단위).
// 시간은 정해진 보기에서만 고른다 (잘못된 값 방지).
import { useState, type FormEvent } from 'react';
import { GAME_RULES } from '../../../shared/constants';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { DotList } from '../../components/Modal';
import { formatDuration } from './format';
import { teacherApi } from '../../lib/teacherApi';
import styles from './Teacher.module.css';

const DURATIONS = [180, 210, 240, 270, 300, 330, 360];
const GROUPS = [1, 2, 3, 4, 5];

export function CreateSessionForm({ onCreated }: { onCreated: (sessionId: string) => void }) {
  const [title, setTitle] = useState('9과 2차시 미니 방탈출');
  const [groupCount, setGroupCount] = useState<number>(GAME_RULES.defaultGroups);
  const [durationSec, setDurationSec] = useState<number>(GAME_RULES.defaultDurationSec);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await teacherApi.createSession(title, groupCount, durationSec);
    setPending(false);
    if (result.ok) onCreated(result.data.sessionId);
    else setError(result.error.message);
  };

  return (
    <div className={styles.createRow}>
      <form className={`${styles.panel} ${styles.createForm} rise-in`} onSubmit={submit} aria-label="설정">
        <label className={styles.field}>
          수업 이름
          <input value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className={styles.field}>
          모둠 수
          <div className={styles.segment} role="radiogroup" aria-label="모둠 수">
            {GROUPS.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={groupCount === n} className={`${styles.segmentItem} ${groupCount === n ? styles.segmentOn : ''}`} onClick={() => setGroupCount(n)}>
                {n}모둠
              </button>
            ))}
          </div>
          <span className={styles.muted}>15명이면 4모둠(4명, 4명, 4명, 3명)을 권장해요. 모둠마다 기기 2대(A팀, B팀)가 필요해요.</span>
        </div>
        <div className={styles.field}>
          제한 시간
          <div className={styles.segment} role="radiogroup" aria-label="제한 시간">
            {DURATIONS.map((sec) => (
              <button key={sec} type="button" role="radio" aria-checked={durationSec === sec} className={`${styles.segmentItem} ${durationSec === sec ? styles.segmentOn : ''}`} onClick={() => setDurationSec(sec)}>
                {formatDuration(sec)}
              </button>
            ))}
          </div>
        </div>
        {error && <Alert kind="error">{error}</Alert>}
        <div>
          <Button type="submit" loading={pending} disabled={title.trim().length === 0}>
            수업 만들기
          </Button>
        </div>
      </form>
      <section className={`${styles.panel} rise-in`} aria-label="미리 보기">
        <h2 className={styles.panelTitle}>이렇게 만들어져요</h2>
        <div className={styles.chipRow}>
          <Chip color="beige">{groupCount}모둠</Chip>
          <Chip color="beige">기기 {groupCount * 2}대</Chip>
          <Chip color="beige">{formatDuration(durationSec)}</Chip>
        </div>
        <DotList items={['열쇠 2개를 모으면 그 자리에서 탈출 성공', 'PASS는 모둠당 한 번, 상대 팀이 동의해야 적용', '미션 3은 PASS를 쓴 모둠만 들어가요', '시작은 준비된 모둠부터, 늦은 모둠은 남은 시간 동안']} />
      </section>
    </div>
  );
}
