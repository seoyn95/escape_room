// 저장소가 해 줘야 하는 일 목록. 개발용(메모리)과 배포용(Upstash Redis)이 똑같이 따른다.

export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  mget(keys: string[]): Promise<(string | null)[]>;
  set(key: string, value: string, ttlSec: number): Promise<void>;
  del(key: string): Promise<void>;
  /**
   * 내가 읽은 뒤로 아무도 바꾸지 않았을 때만 쓴다 (동시에 누른 요청이 서로 덮어쓰지 않게).
   * expected가 null이면 "아직 없는 키"일 때만 쓴다.
   * 썼으면 true, 그사이 누가 바꿨으면 false.
   */
  setIfUnchanged(key: string, expected: string | null, value: string, ttlSec: number): Promise<boolean>;
}
