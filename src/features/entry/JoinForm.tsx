// 입장: 모둠과 A팀/B팀 고르기 (Figma 1-01, 1-02, 명세 S-01).
// 친구가 이미 고른 팀은 "친구가 사용 중"으로 잠긴다.
import { useState } from 'react';
import { groupNumber } from '../../../shared/constants';
import type { GroupId, Role } from '../../../shared/types';
import type { EntryState } from '../../../shared/views';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card, CardTitle } from '../../components/Card';
import { SceneFooter } from '../../components/Scene';
import { teamName } from '../../content/labels';
import { studentApi } from '../../lib/studentApi';
import styles from './Entry.module.css';

interface JoinFormProps {
  entry: EntryState;
  onJoined: () => void;
  onRefresh: () => Promise<void>;
}

export function JoinForm({ entry, onJoined, onRefresh }: JoinFormProps) {
  const [groupId, setGroupId] = useState<GroupId | null>(entry.groups.length === 1 ? entry.groups[0].groupId : null);
  const [role, setRole] = useState<Role | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const group = entry.groups.find((g) => g.groupId === groupId) ?? null;
  const closed = entry.sessionStatus === 'ENDED' || entry.timeOver;

  const join = async () => {
    if (!groupId || !role || pending) return;
    setPending(true);
    setError(null);
    const result = await studentApi.join(entry.sessionId, groupId, role);
    setPending(false);
    if (result.ok) {
      onJoined();
    } else {
      setError(result.error.message);
      setRole(null);
      await onRefresh();
    }
  };

  if (closed) return <Alert kind="info">이 수업의 활동이 끝났어요. 선생님 안내를 들어 주세요.</Alert>;

  return (
    <>
      <Card gap="normal" delay={0.1} label="모둠과 화면 고르기">
        <CardTitle>모둠을 골라요</CardTitle>
        <div className={styles.groups} role="radiogroup" aria-label="모둠">
          {entry.groups.map((g) => {
            const full = g.taken.A && g.taken.B;
            const finished = g.status === 'SUCCESS' || g.status === 'TIMEOUT' || g.status === 'ENDED';
            return (
              <button
                key={g.groupId}
                type="button"
                role="radio"
                aria-checked={groupId === g.groupId}
                className={`${styles.option} ${groupId === g.groupId ? styles.chosen : ''}`}
                disabled={full || finished}
                onClick={() => {
                  setGroupId(g.groupId);
                  setRole(null);
                }}
              >
                {groupNumber(g.groupId)}모둠
                {full && <small>자리 없음</small>}
              </button>
            );
          })}
        </div>
        <CardTitle>화면을 골라요</CardTitle>
        <div className={styles.roles} role="radiogroup" aria-label="화면">
          {(['A', 'B'] as const).map((r) => {
            const taken = group ? group.taken[r] : false;
            return (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={role === r}
                className={`${styles.option} ${styles.role} ${role === r ? styles.chosen : ''}`}
                disabled={!group || taken}
                onClick={() => setRole(r)}
              >
                {teamName(r)}
                {taken && <small>친구가 사용 중</small>}
              </button>
            );
          })}
        </div>
        <p className={styles.help}>한 모둠에 기기 2대가 필요해요. 한 기기는 A팀, 다른 기기는 B팀을 골라요.</p>
      </Card>
      {error && <Alert kind="error">{error}</Alert>}
      <SceneFooter>
        <Button wide disabled={!groupId || !role} loading={pending} onClick={join}>
          입장하기
        </Button>
      </SceneFooter>
    </>
  );
}
