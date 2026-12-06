import { createHash } from 'node:crypto';
import { Redis } from '@upstash/redis';
import { OperationalError } from '../domain/errors.js';
import type { KeyValueStore } from './keyValueStore.js';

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
    this.redis = new Redis({ url, token, automaticDeserialization: false });
  }

  private async request<T>(mode: 'read' | 'write', run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch {
      throw new OperationalError(mode === 'read' ? 'REDIS_READ_FAILED' : 'REDIS_WRITE_FAILED');
    }
  }

  async get(key: string): Promise<string | null> {
    return (await this.request('read', () => this.redis.get<string>(key))) ?? null;
  }

  async mget(keys: string[]): Promise<(string | null)[]> {
    if (keys.length === 0) return [];
    const values = await this.request('read', () => this.redis.mget<(string | null)[]>(...keys));
    return values.map((value) => value ?? null);
  }

  async set(key: string, value: string, ttlSec: number): Promise<void> {
    await this.request('write', () => this.redis.set(key, value, { ex: ttlSec }));
  }

  async del(key: string): Promise<void> {
    await this.request('write', () => this.redis.del(key));
  }

  async setIfUnchanged(key: string, expected: string | null, value: string, ttlSec: number): Promise<boolean> {
    const args =
      expected === null
        ? ['0', '', value, String(ttlSec)]
        : ['1', createHash('sha1').update(expected, 'utf8').digest('hex'), value, String(ttlSec)];
    const result = await this.request('write', () => this.redis.eval(SET_IF_UNCHANGED_SCRIPT, [key], args));
    return Number(result) === 1;
  }
}
