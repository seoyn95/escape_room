// 어떤 저장소를 쓸지 고른다.
// - Upstash 연결 정보가 있으면 Upstash Redis
// - 없으면 내 컴퓨터 개발용 메모리 저장소
// - Vercel에 배포했는데 연결 정보가 없으면 오류 (메모리 저장소는 배포 환경에서 동작하지 않음)
import type { KeyValueStore } from './keyValueStore.js';
import { MemoryStore } from './memoryStore.js';
import { UpstashStore } from './upstashStore.js';

// 개발 서버가 코드를 다시 불러와도 메모리 저장소 내용이 남도록 전역에 둔다.
const globalHolder = globalThis as typeof globalThis & { __escapeRoomStore?: KeyValueStore };

export function getStore(): KeyValueStore {
  if (globalHolder.__escapeRoomStore) return globalHolder.__escapeRoomStore;

  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

  let store: KeyValueStore;
  if (url && token) {
    store = new UpstashStore(url, token);
  } else if (process.env.VERCEL) {
    throw new Error('Upstash Redis 연결 정보가 없습니다. Vercel 대시보드 Storage에서 Redis를 연결하세요.');
  } else {
    store = new MemoryStore();
  }
  globalHolder.__escapeRoomStore = store;
  return store;
}
