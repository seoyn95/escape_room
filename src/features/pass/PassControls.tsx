// PASS 흐름 (Figma 4-01 ~ 4-06, 명세 S-11).
// - PassConfirm: 상단 PASS 버튼을 누른 쪽의 확인 창
// - PassWaiting: 요청한 쪽 화면 아래의 기다림 카드 (남은 시간 막대, 요청 취소)
// - PassPartner: 상대 쪽 동의 창
import type { Membership, RoomSharedView } from '../../../shared/views';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card, CardHeader, CardTitle } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { DotList, Modal, ModalIcon } from '../../components/Modal';
import { useActionRunner } from '../../hooks/useActionRunner';
import { useCountdown } from '../../hooks/useCountdown';
import type { SendAction } from '../../hooks/useGameActions';
import { otherRoleOf } from '../game/roles';
import styles from './Pass.module.css';

const PASS_SECONDS = 15;

export function PassConfirm({ room, send, onClose }: { room: RoomSharedView; send: SendAction; onClose: () => void }) {
  const { run, pending, feedback } = useActionRunner(send);
  const request = async () => {
    const result = await run({ type: 'REQUEST_PASS' });
    if (result?.ok) onClose();
  };
  return (
    <Modal label="이 문제를 건너뛸까요?" onClose={onClose}>
      <ModalIcon mark="?" />
      <CardTitle size="big">이 문제를 건너뛸까요?</CardTitle>
      {room.phase === 'LOCK' && <Alert kind="error">이미 답을 맞혔어요. 비밀번호를 먼저 확인해 보세요.</Alert>}
      <DotList items={['PASS는 모둠에 한 번만 쓸 수 있어요.', '건너뛴 문제의 열쇠는 얻지 못해요.', '친구가 동의해야 확정돼요.']} />
      {feedback?.tone === 'error' && <Alert kind="error">{feedback.text}</Alert>}
      <Button variant="danger" loading={pending} onClick={request}>
        PASS 요청하기
      </Button>
      <Button variant="secondary" onClick={onClose}>
        계속 풀기
      </Button>
    </Modal>
  );
}

export function PassWaiting({ room, send }: { room: RoomSharedView; send: SendAction }) {
  const request = room.passRequest;
  const left = useCountdown(request?.expiresAt ?? null);
  const { run, pending } = useActionRunner(send);
  if (!request || left === null) return null;
  return (
    <div className={styles.waiting}>
      <Card gap="small" motion="rise" label="PASS 기다림">
        <CardHeader title="친구의 동의를 기다려요" right={<Chip color="orange">{left}초</Chip>} />
        <div className={styles.bar} aria-hidden="true">
          <div className={styles.barFill} style={{ width: `${Math.min(100, (left / PASS_SECONDS) * 100)}%` }} />
        </div>
        <p className={styles.text}>아직 PASS를 쓰지 않았어요. 그동안 게임 시간은 계속 흘러요.</p>
        <div>
          <Button variant="secondary" size="small" loading={pending} onClick={() => run({ type: 'CANCEL_PASS', passRequestId: request.id })}>
            요청 취소
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function PassPartner({ room, me, send }: { room: RoomSharedView; me: Membership; send: SendAction }) {
  const request = room.passRequest;
  const left = useCountdown(request?.expiresAt ?? null);
  const { run, pending, feedback } = useActionRunner(send);
  if (!request || left === null || left === 0) return null;
  return (
    <Modal label="친구가 PASS를 요청했어요">
      <ModalIcon mark="!" />
      <CardTitle>{otherRoleOf(me.role)}팀 친구가 PASS를 요청했어요</CardTitle>
      <Chip color="orange">{left}초 안에 골라요</Chip>
      <p className={styles.strong}>동의하면 이 문제를 건너뛰고, 열쇠는 얻지 못해요.</p>
      {feedback?.tone === 'error' && <Alert kind="error">{feedback.text}</Alert>}
      <Button variant="danger" loading={pending} onClick={() => run({ type: 'ACCEPT_PASS', passRequestId: request.id })}>
        동의 (PASS)
      </Button>
      <Button variant="secondary" disabled={pending} onClick={() => run({ type: 'DECLINE_PASS', passRequestId: request.id })}>
        계속 풀기
      </Button>
    </Modal>
  );
}
