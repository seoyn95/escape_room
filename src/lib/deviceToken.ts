import { newDeviceToken } from './randomId';

const STORAGE_KEY = 'fer.deviceToken';
const VALID = /^[A-Za-z0-9_-]{20,100}$/;
let memoryToken: string | null = null;

export function getDeviceToken(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && VALID.test(saved)) return saved;
    const fresh = newDeviceToken();
    localStorage.setItem(STORAGE_KEY, fresh);
    return fresh;
  } catch {
    memoryToken ??= newDeviceToken();
    return memoryToken;
  }
}
