// 대기 중에 자리에서 나가기 (S-02).
import { leaveSlot } from '../../domain/membership.js';
import { applyTimeouts } from '../../domain/progress.js';
import { mutateSession, type RepoDeps } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';
import { ensureNotExpired } from '../common.js';

export async function handleLeave(deps: RepoDeps, uid: string, input: { sessionId: string; membershipEpoch: number }): Promise<Response> {
  const { now } = await mutateSession(deps, input.sessionId, (doc, now) => {
    ensureNotExpired(doc, now);
    applyTimeouts(doc, now);
    leaveSlot(doc, uid, input.membershipEpoch);
  });
  return okResponse({ left: true }, now);
}
