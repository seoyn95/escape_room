// 서버에 요청 보내기. 네트워크가 끊겨도 앱이 멈추지 않도록 항상 정해진 모양으로 돌려준다.
import type { ApiError, ApiResponse } from '../../shared/api';
import { recordServerTime } from './serverClock';

const TIMEOUT_MS = 12_000;

export async function postApi<T>(path: '/api/student' | '/api/teacher', body: object, token: string | null): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const sentAt = Date.now();

  try {
    const response = await fetch(path, { method: 'POST', headers, body: JSON.stringify(body), signal: controller.signal });
    const json = (await response.json()) as ApiResponse<T>;
    if (typeof json?.serverNow === 'number') recordServerTime(json.serverNow, sentAt, Date.now());
    return json;
  } catch {
    return networkError();
  } finally {
    clearTimeout(timer);
  }
}

function networkError(): ApiError {
  return {
    ok: false,
    serverNow: Date.now(),
    error: { code: 'TEMPORARY_UNAVAILABLE', message: '연결을 확인하고 다시 시도하세요.' },
  };
}
