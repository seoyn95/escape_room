// 학생 기기 토큰 보관. 새로고침해도 같은 학생으로 인식되도록 브라우저 저장소에 둔다.
// 저장소를 쓸 수 없는 브라우저(일부 시크릿 모드)는 탭이 열려 있는 동안만 기억한다.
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
