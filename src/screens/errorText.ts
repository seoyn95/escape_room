// 학생 화면을 더 진행할 수 없는 오류인지 판단한다 (명세 S-15).
import type { ApiError } from '../../shared/api';

export function isFatalSessionError(error: ApiError['error'] | null): boolean {
  return error?.code === 'SESSION_NOT_FOUND' || error?.code === 'SESSION_EXPIRED';
}

export const FATAL_SESSION_MESSAGE = '수업이 종료되었거나 링크가 만료되었어요. 선생님 화면의 새 QR을 확인하세요.';
