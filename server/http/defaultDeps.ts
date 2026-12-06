// 실제 실행할 때 쓰는 저장소와 시계.
import { getStore } from '../db/getStore.js';
import type { RepoDeps } from '../db/sessionRepository.js';

export function defaultDeps(): RepoDeps {
  return { store: getStore(), clock: () => Date.now() };
}
