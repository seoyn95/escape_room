// 여러 처리기가 같이 쓰는 도우미.
import { ensure } from '../domain/errors.js';
import type { SessionDoc } from '../domain/model.js';
import { applyTimeouts } from '../domain/progress.js';
import { loadSession, mutateSession, type RepoDeps } from '../db/sessionRepository.js';

/** 학생 링크 유효기간(생성 후 24시간)이 지나면 거절 */
export function ensureNotExpired(doc: SessionDoc, now: number): void {
  ensure(now < doc.expiresAt, 'SESSION_EXPIRED');
}

/**
 * 읽기 전용 요청에서 쓰는 함수: 수업 문서를 읽고, 시간 종료 처리가 필요하면 그것만 저장한다.
 * (마감 시각을 지나고 처음 들어온 요청이 종료를 확정한다. 명세 14.4절)
 */
export async function loadWithTimeouts(deps: RepoDeps, sessionId: string): Promise<{ doc: SessionDoc; now: number }> {
  const doc = await loadSession(deps, sessionId);
  const now = deps.clock();
  const before = JSON.stringify(doc);
  applyTimeouts(doc, now);
  if (JSON.stringify(doc) === before) return { doc, now };

  const saved = await mutateSession(deps, sessionId, (fresh, freshNow) => applyTimeouts(fresh, freshNow));
  return { doc: saved.doc, now: saved.now };
}
