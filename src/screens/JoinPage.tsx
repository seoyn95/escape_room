// /join/:sessionId  입장 화면 (Figma 1-01 ~ 1-03). 이미 자리가 있는 기기는 게임 화면으로 바로 보낸다.
import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import type { EntryState } from '../../shared/views';
import { Alert } from '../components/Alert';
import { Card, CardTitle } from '../components/Card';
import { Scene, SceneSpacer } from '../components/Scene';
import { StatusScreen } from '../components/StatusScreen';
import { GAME_TITLE } from '../content/labels';
import { JoinForm } from '../features/entry/JoinForm';
import { usePolling } from '../hooks/usePolling';
import { studentApi } from '../lib/studentApi';
import { FATAL_SESSION_MESSAGE, isFatalSessionError } from './errorText';

export function JoinPage() {
  const { sessionId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  const load = useCallback(() => studentApi.entry(sessionId), [sessionId]);
  const { data: entry, error, refresh } = usePolling<EntryState>(load, 3_000);
  const goPlay = useCallback(() => navigate(`/play/${sessionId}`), [navigate, sessionId]);

  useEffect(() => {
    if (entry?.me) goPlay();
  }, [entry?.me, goPlay]);

  if (isFatalSessionError(error)) {
    return (
      <StatusScreen mark="?" title="입장할 수 없어요">
        {FATAL_SESSION_MESSAGE}
      </StatusScreen>
    );
  }
  if (!entry) return <StatusScreen title="불러오는 중…">{error && <p>{error.message}</p>}</StatusScreen>;

  return (
    <Scene bg="entrance">
      <Card center gap="small" motion="pop" label={GAME_TITLE}>
        <CardTitle size="big">{GAME_TITLE}</CardTitle>
        <strong>친구와 열쇠 2개를 모아 탈출해요!</strong>
      </Card>
      {notice && <Alert kind="error">{notice}</Alert>}
      <SceneSpacer />
      <JoinForm entry={entry} onJoined={goPlay} onRefresh={refresh} />
    </Scene>
  );
}
