import type { GroupId, Role } from '../../shared/types.js';
import type { SessionListItem } from '../../shared/views.js';
import { GameError, OperationalError } from '../domain/errors.js';
import { SESSION_STORAGE_TTL_SEC, type SessionDoc } from '../domain/model.js';
import type { KeyValueStore } from './keyValueStore.js';

const PREFIX = 'fer';
const sessionKey = (sessionId: string) => `${PREFIX}:session:${sessionId}`;
const presenceKey = (sessionId: string, groupId: GroupId, role: Role, epoch: number) =>
  `${PREFIX}:presence:${sessionId}:${groupId}:${role}:${epoch}`;
const SESSION_INDEX_KEY = `${PREFIX}:sessions`;

const MAX_ATTEMPTS = 8;
export const ONLINE_WINDOW_MS = 10_000;
const PRESENCE_TTL_SEC = 60;

export interface RepoDeps {
  store: KeyValueStore;
  clock: () => number;
}

export async function loadSession(deps: RepoDeps, sessionId: string): Promise<SessionDoc> {
  const raw = await deps.store.get(sessionKey(sessionId));
  if (raw === null) throw new GameError('SESSION_NOT_FOUND');
  return JSON.parse(raw) as SessionDoc;
}

export async function saveNewSession(deps: RepoDeps, doc: SessionDoc): Promise<void> {
  const saved = await deps.store.setIfUnchanged(sessionKey(doc.sessionId), null, JSON.stringify(doc), SESSION_STORAGE_TTL_SEC);
  if (!saved) throw new OperationalError('SESSION_ID_COLLISION', 'TEMPORARY_UNAVAILABLE', '같은 수업 번호가 이미 있어요. 다시 만들어 주세요.');
}

export async function deleteSessionData(deps: RepoDeps, sessionId: string): Promise<void> {
  await deps.store.del(sessionKey(sessionId));
}

export async function mutateSession<T>(
  deps: RepoDeps,
  sessionId: string,
  change: (doc: SessionDoc, now: number) => T,
): Promise<{ value: T; doc: SessionDoc; now: number }> {
  const key = sessionKey(sessionId);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const raw = await deps.store.get(key);
    if (raw === null) throw new GameError('SESSION_NOT_FOUND');
    const doc = JSON.parse(raw) as SessionDoc;
    const now = deps.clock();

    let value: T | undefined;
    let ruleError: GameError | null = null;
    try {
      value = change(doc, now);
    } catch (error) {
      if (!(error instanceof GameError)) throw error;
      ruleError = error;
    }

    const next = JSON.stringify(doc);
    if (next !== raw) {
      const saved = await deps.store.setIfUnchanged(key, raw, next, SESSION_STORAGE_TTL_SEC);
      if (!saved) {
        await wait(15 + Math.random() * 60);
        continue;
      }
    }
    if (ruleError) throw ruleError;
    return { value: value as T, doc, now };
  }
  throw new OperationalError('SESSION_WRITE_CONFLICT', 'TEMPORARY_UNAVAILABLE');
}


export async function addToSessionIndex(deps: RepoDeps, item: SessionListItem): Promise<void> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const raw = await deps.store.get(SESSION_INDEX_KEY);
    const list = raw ? (JSON.parse(raw) as SessionListItem[]) : [];
    const next = [item, ...list.filter((s) => s.sessionId !== item.sessionId)].slice(0, 50);
    if (await deps.store.setIfUnchanged(SESSION_INDEX_KEY, raw, JSON.stringify(next), SESSION_STORAGE_TTL_SEC)) return;
    await wait(15 + Math.random() * 60);
  }
  throw new OperationalError('SESSION_INDEX_CONFLICT', 'TEMPORARY_UNAVAILABLE');
}

export async function listSessions(deps: RepoDeps): Promise<SessionListItem[]> {
  const raw = await deps.store.get(SESSION_INDEX_KEY);
  const list = raw ? (JSON.parse(raw) as SessionListItem[]) : [];
  if (list.length === 0) return [];
  const docs = await deps.store.mget(list.map((s) => sessionKey(s.sessionId)));
  return list.filter((_, index) => docs[index] !== null);
}


export async function markOnline(deps: RepoDeps, sessionId: string, groupId: GroupId, role: Role, epoch: number): Promise<void> {
  await deps.store.set(presenceKey(sessionId, groupId, role, epoch), String(deps.clock()), PRESENCE_TTL_SEC);
}

export interface SlotRef {
  groupId: GroupId;
  role: Role;
  epoch: number;
}

export async function readPresence(deps: RepoDeps, sessionId: string, slots: SlotRef[]): Promise<{ online: boolean; agoSec: number | null }[]> {
  const values = await deps.store.mget(slots.map((s) => presenceKey(sessionId, s.groupId, s.role, s.epoch)));
  const now = deps.clock();
  return values.map((value) => {
    if (value === null) return { online: false, agoSec: null };
    const ago = now - Number(value);
    return { online: ago < ONLINE_WINDOW_MS, agoSec: Math.max(0, Math.floor(ago / 1000)) };
  });
}

export async function readOnline(deps: RepoDeps, sessionId: string, slots: SlotRef[]): Promise<boolean[]> {
  return (await readPresence(deps, sessionId, slots)).map((p) => p.online);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
