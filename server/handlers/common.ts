import { ensure } from '../domain/errors.js';
import type { SessionDoc } from '../domain/model.js';
import { applyTimeouts } from '../domain/progress.js';
import { loadSession, mutateSession, type RepoDeps } from '../db/sessionRepository.js';

export function ensureNotExpired(doc: SessionDoc, now: number): void {
  ensure(now < doc.expiresAt, 'SESSION_EXPIRED');
}

export async function loadWithTimeouts(deps: RepoDeps, sessionId: string): Promise<{ doc: SessionDoc; now: number }> {
  const doc = await loadSession(deps, sessionId);
  const now = deps.clock();
  const before = JSON.stringify(doc);
  applyTimeouts(doc, now);
  if (JSON.stringify(doc) === before) return { doc, now };

  const saved = await mutateSession(deps, sessionId, (fresh, freshNow) => applyTimeouts(fresh, freshNow));
  return { doc: saved.doc, now: saved.now };
}
