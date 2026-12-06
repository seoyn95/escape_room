import type { GroupId, Role } from '../../../shared/types.js';
import { joinSlot } from '../../domain/membership.js';
import { applyTimeouts } from '../../domain/progress.js';
import { mutateSession, type RepoDeps } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';
import { ensureNotExpired } from '../common.js';

export async function handleJoin(
  deps: RepoDeps,
  uid: string,
  input: { sessionId: string; groupId: GroupId; role: Role },
): Promise<Response> {
  const { value, now } = await mutateSession(deps, input.sessionId, (doc, now) => {
    ensureNotExpired(doc, now);
    applyTimeouts(doc, now);
    return joinSlot(doc, uid, input.groupId, input.role, now);
  });
  return okResponse(value, now);
}
