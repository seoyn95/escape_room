import type { RepoDeps } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';
import { buildSessionAnalytics } from '../../views/sessionAnalytics.js';
import { loadWithTimeouts } from '../common.js';
import { loadTeacherPresence } from './state.js';

export async function handleSessionAnalytics(deps: RepoDeps, sessionId: string): Promise<Response> {
  const { doc, now } = await loadWithTimeouts(deps, sessionId);
  const presence = await loadTeacherPresence(deps, doc);
  return okResponse(buildSessionAnalytics(doc, presence), now);
}
