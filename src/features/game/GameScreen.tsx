// 게임 진행 화면: 상단 정보판을 만들어 내려 주고, 서버가 정해 준 화면(screen)을 보여 준다.
// PASS 확인 창, 기다림 카드, 상대 동의 창, 알림(토스트), 다시 연결 안내도 여기서 띄운다.
import { Fragment, useEffect, useRef, useState } from 'react';
import type { Membership, RoleView, RoomSharedView, StudentState } from '../../../shared/views';
import type { SendAction } from '../../hooks/useGameActions';
import type { ConnectionStatus } from '../../hooks/usePolling';
import { LockScreen } from '../lock/LockScreen';
import { RelayScreen } from '../lock/RelayScreen';
import { LetterBuilder } from '../mission1/LetterBuilder';
import { RoomExplore } from '../mission1/RoomExplore';
import { ControlPanel } from '../mission2/ControlPanel';
import { TransportRecord } from '../mission2/TransportRecord';
import { MessageReceiver } from '../mission3/MessageReceiver';
import { RecordBook } from '../mission3/RecordBook';
import { PassConfirm, PassPartner, PassWaiting } from '../pass/PassControls';
import { ResultScreen } from '../result/ResultScreen';
import { Hud } from './Hud';
import { HudContext } from './GameScene';
import { ReconnectOverlay } from './ReconnectOverlay';
import { Toast } from './Toast';

interface GameScreenProps {
  state: StudentState;
  room: RoomSharedView;
  view: RoleView;
  me: Membership;
  send: SendAction;
  connection: ConnectionStatus;
}

export function GameScreen({ state, room, view, me, send, connection }: GameScreenProps) {
  const [confirming, setConfirming] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const playing = room.status === 'ACTIVE';

  usePassCancelledNotice(room, me, setToast);

  // 상단 PASS 버튼 (명세 9.3절): 쓸 수 있으면 확인 창, 아니면 안내만
  const onPass = () => {
    if (!playing) return;
    if (room.passUsed) setToast('PASS는 이미 썼어요. 마지막 문제는 함께 끝까지 풀어요!');
    else if (room.mission === 'M3') setToast('마지막 문제는 PASS할 수 없어요.');
    else if (room.passRequest) setToast('이미 PASS 요청이 진행 중이에요.');
    else setConfirming(true);
  };

  const hud = view.screen === 'RESULT' ? null : <Hud room={room} me={me} connection={connection} onPass={onPass} />;
  const myRequest = room.passRequest?.requester === me.role;

  return (
    <HudContext.Provider value={hud}>
      <Fragment key={`${room.mission}-${view.screen}`}>
        <ScreenSwitch state={state} room={room} view={view} me={me} send={send} />
      </Fragment>
      {playing && confirming && <PassConfirm room={room} send={send} onClose={() => setConfirming(false)} />}
      {playing && myRequest && <PassWaiting room={room} send={send} />}
      {playing && room.passRequest && !myRequest && <PassPartner room={room} me={me} send={send} />}
      {toast && <Toast text={toast} onDone={() => setToast(null)} />}
      {connection === 'reconnecting' && <ReconnectOverlay />}
    </HudContext.Provider>
  );
}

/** 내가 보낸 PASS 요청이 받아들여지지 않고 사라지면 안내한다 (Figma 4-05) */
function usePassCancelledNotice(room: RoomSharedView, me: Membership, show: (text: string) => void) {
  const previous = useRef(room);
  useEffect(() => {
    const before = previous.current;
    previous.current = room;
    const hadMine = before.passRequest?.requester === me.role;
    if (hadMine && !room.passRequest && !room.passUsed && before.mission === room.mission) {
      show('PASS가 적용되지 않았어요. 친구가 계속 풀기를 골랐거나 15초가 지났어요. 함께 계속 풀어 봐요!');
    }
  }, [room, me.role, show]);
}

function ScreenSwitch({ state, room, view, me, send }: Omit<GameScreenProps, 'connection'>) {
  const common = { room, state, send };
  switch (view.screen) {
    case 'M1_EXPLORE':
      return <RoomExplore view={view} {...common} />;
    case 'M1_BUILD':
      return <LetterBuilder view={view} {...common} />;
    case 'M2_RECORD':
      return <TransportRecord view={view} {...common} />;
    case 'M2_PANEL':
      return <ControlPanel view={view} {...common} />;
    case 'M3_MESSAGES':
      return <MessageReceiver view={view} {...common} />;
    case 'M3_LEDGER':
      return <RecordBook view={view} {...common} />;
    case 'LOCK':
      return <LockScreen view={view} {...common} />;
    case 'RELAY':
      return <RelayScreen view={view} {...common} />;
    case 'RESULT':
      return <ResultScreen view={view} room={room} me={me} />;
    case 'WAITING':
      return null;
  }
}
