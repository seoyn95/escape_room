// 배포용 저장소: Upstash Redis (Vercel 대시보드의 Storage에서 연결).
import { createHash } from 'node:crypto';
import { Redis } from '@upstash/redis';
import type { KeyValueStore } from './keyValueStore.js';

// "읽은 값과 지금 값이 같을 때만 쓰기"를 Redis 안에서 한 번에 처리하는 작은 스크립트.
// 읽은 값 전체를 다시 보내지 않고 지문(SHA-1)만 보내서 비교한다.
// ARGV[1]: 기대하는 값이 있으면 '1', 키가 없어야 하면 '0'
// ARGV[2]: 기대하는 값의 지문, ARGV[3]: 새 값, ARGV[4]: 보관 시간(초)
const SET_IF_UNCHANGED_SCRIPT = `
local current = redis.call('GET', KEYS[1])
if ARGV[1] == '0' then
  if current then return 0 end
else
  if not current then return 0 end
  if redis.sha1hex(current) ~= ARGV[2] then return 0 end
end
redis.call('SET', KEYS[1], ARGV[3], 'EX', tonumber(ARGV[4]))
return 1
`;

export class UpstashStore implements KeyValueStore {
  private readonly redis: Redis;

  constructor(url: string, token: string) {
    // automaticDeserialization: false → 저장한 글자를 그대로 돌려받는다 (JSON 변환은 우리가 직접 함)
    this.redis = new Redis({ url, token, automaticDeserialization: false });
  }

  async get(key: string): Promise<string | null> {
    return (await this.redis.get<string>(key)) ?? null;
  }

  async mget(keys: string[]): Promise<(string | null)[]> {
    if (keys.length === 0) return [];
    const values = await this.redis.mget<(string | null)[]>(...keys);
    return values.map((value) => value ?? null);
  }

  async set(key: string, value: string, ttlSec: number): Promise<void> {
    await this.redis.set(key, value, { ex: ttlSec });
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async setIfUnchanged(key: string, expected: string | null, value: string, ttlSec: number): Promise<boolean> {
    const args =
      expected === null
        ? ['0', '', value, String(ttlSec)]
        : ['1', createHash('sha1').update(expected, 'utf8').digest('hex'), value, String(ttlSec)];
    const result = await this.redis.eval(SET_IF_UNCHANGED_SCRIPT, [key], args);
    return Number(result) === 1;
  }
}
