import type { KeyValueStore } from './keyValueStore.js';
import { MemoryStore } from './memoryStore.js';
import { UpstashStore } from './upstashStore.js';
import { OperationalError } from '../domain/errors.js';

const globalHolder = globalThis as typeof globalThis & { __escapeRoomStore?: KeyValueStore };

export function getStore(): KeyValueStore {
  if (globalHolder.__escapeRoomStore) return globalHolder.__escapeRoomStore;

  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

  let store: KeyValueStore;
  if (url && token) {
    store = new UpstashStore(url, token);
  } else if (process.env.VERCEL) {
    throw new OperationalError('REDIS_NOT_CONFIGURED');
  } else {
    store = new MemoryStore();
  }
  globalHolder.__escapeRoomStore = store;
  return store;
}
