import type { ActionEnvelope } from '../../../shared/api.js';
import { applyTimeouts } from '../../domain/progress.js';
import { runStudentAction } from '../../domain/studentAction.js';
import { mutateSession, type RepoDeps } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';
import { ensureNotExpired } from '../common.js';

export async function handleAction(deps: RepoDeps, uid: string, input: { sessionId: string; envelope: ActionEnvelope }): Promise<Response> {
  const { value, now } = await mutateSession(deps, input.sessionId, (doc, now) => {
    ensureNotExpired(doc, now);
    applyTimeouts(doc, now);
    return runStudentAction(doc, uid, input.envelope, now);
  });
  return okResponse(value.result, now, value.revision);
}
