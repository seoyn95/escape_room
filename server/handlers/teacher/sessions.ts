import { randomBytes } from 'node:crypto';
import { ensure } from '../../domain/errors.js';
import { newSessionDoc } from '../../domain/model.js';
import {
  addToSessionIndex,
  deleteSessionData,
  listSessions,
  loadSession,
  saveNewSession,
  type RepoDeps,
} from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';

export async function handleListSessions(deps: RepoDeps): Promise<Response> {
  return okResponse(await listSessions(deps), deps.clock());
}

export async function handleCreateSession(
  deps: RepoDeps,
  input: { title: string; groupCount: number; durationSec: number },
): Promise<Response> {
  const now = deps.clock();
  const sessionId = randomBytes(9).toString('base64url');
  const doc = newSessionDoc({ sessionId, ...input, now });
  await saveNewSession(deps, doc);
  await addToSessionIndex(deps, { sessionId, title: doc.title, createdAt: now });
  return okResponse({ sessionId }, now);
}

export async function handleDeleteSession(deps: RepoDeps, sessionId: string): Promise<Response> {
  const doc = await loadSession(deps, sessionId);
  const now = deps.clock();
  ensure(doc.status === 'ENDED' || now >= doc.expiresAt, 'GAME_TERMINAL', '먼저 수업 종료를 눌러 주세요.');
  await deleteSessionData(deps, sessionId);
  return okResponse({ deleted: true }, now);
}
