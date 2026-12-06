// 개발과 테스트용 저장소. 컴퓨터 메모리에만 저장하므로 서버를 끄면 사라진다.
import type { KeyValueStore } from './keyValueStore.js';

interface Entry {
  value: string;
  expiresAt: number;
}

export class MemoryStore implements KeyValueStore {
  private readonly data = new Map<string, Entry>();

  async get(key: string): Promise<string | null> {
    return this.read(key);
  }

  async mget(keys: string[]): Promise<(string | null)[]> {
    return keys.map((key) => this.read(key));
  }

  async set(key: string, value: string, ttlSec: number): Promise<void> {
    this.data.set(key, { value, expiresAt: Date.now() + ttlSec * 1000 });
  }

  async del(key: string): Promise<void> {
    this.data.delete(key);
  }

  async setIfUnchanged(key: string, expected: string | null, value: string, ttlSec: number): Promise<boolean> {
    if (this.read(key) !== expected) return false;
    this.data.set(key, { value, expiresAt: Date.now() + ttlSec * 1000 });
    return true;
  }

  private read(key: string): string | null {
    const entry = this.data.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.data.delete(key);
      return null;
    }
    return entry.value;
  }
}
