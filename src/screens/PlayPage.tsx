import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { StatusScreen } from '../components/StatusScreen';
import { WaitingRoom } from '../features/entry/WaitingRoom';
import { GameScreen } from '../features/game/GameScreen';
import { HudContext } from '../features/game/GameScene';
import { Hud } from '../features/game/Hud';
import { TransitionScreen } from '../features/game/TransitionScreen';
import { useTransitions } from '../features/game/useTransitions';
import { useGameActions } from '../hooks/useGameActions';
import { useStudentState } from '../hooks/useStudentState';
import { FATAL_SESSION_MESSAGE, isFatalSessionError } from './errorText';

export function PlayPage() {
  const { sessionId = '' } = useParams();
  const navigate = useNavigate();
  const { data: state, error, refresh, connection } = useStudentState(sessionId);
  const send = useGameActions(sessionId, state, refresh);
  const transitions = useTransitions(state?.room ?? null);
  const wasMember = useRef(false);

  useEffect(() => {
    if (!state) return;
    if (state.me) {
      wasMember.current = true;
      return;
    }
    const notice = wasMember.current ? '이 화면의 역할이 변경되었어요. 선생님에게 확인하세요.' : undefined;
    navigate(`/join/${sessionId}`, { replace: true, state: notice ? { notice } : null });
  }, [state, navigate, sessionId]);

  if (isFatalSessionError(error)) {
    return (
      <StatusScreen mark="?" title="수업에 연결할 수 없어요">
        {FATAL_SESSION_MESSAGE}
      </StatusScreen>
    );
  }
  if (!state?.me || !state.room || !state.view) {
    return <StatusScreen title="연결 중…">{error && <p>{error.message}</p>}</StatusScreen>;
  }

  const { me, room, view } = state;

  if (transitions.current) {
    const hud = transitions.current === 'start' ? null : <Hud room={room} me={me} connection={connection} onPass={() => undefined} />;
    return (
      <HudContext.Provider value={hud}>
        <TransitionScreen kind={transitions.current} onDone={transitions.done} />
      </HudContext.Provider>
    );
  }
  if (view.screen === 'WAITING') {
    return <WaitingRoom sessionId={sessionId} room={room} me={me} refresh={refresh} onLeft={() => navigate(`/join/${sessionId}`)} />;
  }
  return <GameScreen state={state} room={room} view={view} me={me} send={send} connection={connection} />;
}
