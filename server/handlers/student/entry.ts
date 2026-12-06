// 입장 화면(S-01) 정보: 모둠별 자리 점유 여부.
import type { RepoDeps } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';
import { buildEntryState } from '../../views/studentView.js';
import { ensureNotExpired, loadWithTimeouts } from '../common.js';

export async function handleEntry(deps: RepoDeps, uid: string, sessionId: string): Promise<Response> {
  const { doc, now } = await loadWithTimeouts(deps, sessionId);
  ensureNotExpired(doc, now);
  return okResponse(buildEntryState(doc, uid, now), now);
}
