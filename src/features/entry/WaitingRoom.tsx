// 준비 대기 (Figma 1-04, 1-05, 명세 S-02): 두 화면이 모두 준비를 누르고, 선생님이 시작하면 게임이 시작된다.
import { useState } from 'react';
import type { ApiResponse } from '../../../shared/api';
import { groupNumber } from '../../../shared/constants';
import type { Membership, RoomSharedView } from '../../../shared/views';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card, CardHeader } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { Scene, SceneFooter, SceneSpacer } from '../../components/Scene';
import { SpeechBubble } from '../../components/SpeechBubble';
import { teamName } from '../../content/labels';
import { studentApi } from '../../lib/studentApi';
import { otherRoleOf } from '../game/roles';
import styles from './Entry.module.css';

interface WaitingRoomProps {
  sessionId: string;
  room: RoomSharedView;
  me: Membership;
  refresh: () => Promise<void>;
  onLeft: () => void;
}

export function WaitingRoom({ sessionId, room, me, refresh, onLeft }: WaitingRoomProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const friend = otherRoleOf(me.role);
  const myReady = room.ready[me.role];
  const friendReady = room.ready[friend];
  const both = myReady && friendReady;

  const call = async (work: () => Promise<ApiResponse<unknown>>, after?: () => void) => {
    setPending(true);
    setError(null);
    const result = await work();
    setPending(false);
    if (!result.ok) setError(result.error.message);
    else after?.();
    await refresh();
  };

  return (
    <Scene bg="door">
      <Card gap="small" label="오두막 문 앞">
        <CardHeader title="오두막 문 앞" right={<Chip color="green">{`${groupNumber(me.groupId)}모둠 ${teamName(me.role)}`}</Chip>} />
        <p className={styles.small}>{both ? '두 팀 모두 준비됐어요!' : '친구가 들어오면 준비 완료를 눌러요.'}</p>
      </Card>
      <SceneSpacer />
      <Card gap="normal" delay={0.1} label="준비 상태">
        <div className={styles.status}>
          <span>나 ({teamName(me.role)})</span>
          <Chip color={myReady ? 'green' : 'gray'}>{myReady ? '준비 완료 ✓' : '준비 전'}</Chip>
        </div>
        <div className={styles.status}>
          <span>친구 ({teamName(friend)})</span>
          <Chip color={friendReady ? 'green' : room.joined[friend] ? 'gray' : 'orange'}>{friendReady ? '준비 완료 ✓' : room.joined[friend] ? '준비 전' : '접속 대기'}</Chip>
        </div>
      </Card>
      {both ? (
        <SpeechBubble title="선생님이 시작하면 문이 열려요">잠깐만 기다려 주세요. 시작하면 화면이 바뀌어요.</SpeechBubble>
      ) : (
        <SpeechBubble title="중국어로 말해서 단서를 전해요">화면은 친구에게 보여 주지 않아요. 단어를 소리 내어 말해 주세요.</SpeechBubble>
      )}
      {error && <Alert kind="error">{error}</Alert>}
      <SceneFooter>
        {!myReady ? (
          <>
            <Button wide loading={pending} onClick={() => call(() => studentApi.ready(sessionId, me.epoch, true))}>
              준비 완료
            </Button>
            <Button variant="secondary" wide disabled={pending} onClick={() => call(() => studentApi.leave(sessionId, me.epoch), onLeft)}>
              나가기 (다른 자리 고르기)
            </Button>
          </>
        ) : (
          <Button variant="secondary" wide loading={pending} onClick={() => call(() => studentApi.ready(sessionId, me.epoch, false))}>
            준비 취소
          </Button>
        )}
      </SceneFooter>
    </Scene>
  );
}
