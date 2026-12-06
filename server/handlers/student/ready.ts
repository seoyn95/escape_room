// 준비 완료 / 준비 취소 (S-02).
import { setReady } from '../../domain/membership.js';
import { applyTimeouts } from '../../domain/progress.js';
import { mutateSession, type RepoDeps } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';
import { ensureNotExpired } from '../common.js';

export async function handleReady(
  deps: RepoDeps,
  uid: string,
  input: { sessionId: string; membershipEpoch: number; ready: boolean },
): Promise<Response> {
  const { now } = await mutateSession(deps, input.sessionId, (doc, now) => {
    ensureNotExpired(doc, now);
    applyTimeouts(doc, now);
    setReady(doc, uid, input.membershipEpoch, input.ready);
  });
  return okResponse({ ready: input.ready }, now);
}
