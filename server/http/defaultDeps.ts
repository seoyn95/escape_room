import { getStore } from '../db/getStore.js';
import type { RepoDeps } from '../db/sessionRepository.js';

export function defaultDeps(): RepoDeps {
  return { store: getStore(), clock: () => Date.now() };
}
