
export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  mget(keys: string[]): Promise<(string | null)[]>;
  set(key: string, value: string, ttlSec: number): Promise<void>;
  del(key: string): Promise<void>;
  setIfUnchanged(key: string, expected: string | null, value: string, ttlSec: number): Promise<boolean>;
}
