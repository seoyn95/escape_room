// 수업 목록, 새 수업 만들기, 수업 삭제 (S-16).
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
  // 12글자 무작위 수업 번호 (추측하기 어렵게)
  const sessionId = randomBytes(9).toString('base64url');
  const doc = newSessionDoc({ sessionId, ...input, now });
  await saveNewSession(deps, doc);
  await addToSessionIndex(deps, { sessionId, title: doc.title, createdAt: now });
  return okResponse({ sessionId }, now);
}

/** 끝났거나 유효기간이 지난 수업만 지울 수 있다 (명세 15.2절) */
export async function handleDeleteSession(deps: RepoDeps, sessionId: string): Promise<Response> {
  const doc = await loadSession(deps, sessionId);
  const now = deps.clock();
  ensure(doc.status === 'ENDED' || now >= doc.expiresAt, 'GAME_TERMINAL', '먼저 수업 종료를 눌러 주세요.');
  await deleteSessionData(deps, sessionId);
  return okResponse({ deleted: true }, now);
}
