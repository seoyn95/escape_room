// 교사 로그인 (S-16). 비밀번호가 틀리면 잠깐 기다렸다가 거절한다 (무작위 대입 늦추기).
import { createTeacherToken, isTeacherPassword } from '../../auth/teacherAuth.js';
import { GameError } from '../../domain/errors.js';
import type { RepoDeps } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';

const WRONG_PASSWORD_DELAY_MS = 600;

export async function handleLogin(deps: RepoDeps, password: string): Promise<Response> {
  if (!isTeacherPassword(password)) {
    await new Promise((resolve) => setTimeout(resolve, WRONG_PASSWORD_DELAY_MS));
    throw new GameError('AUTH_REQUIRED', '비밀번호가 맞지 않아요.');
  }
  const now = deps.clock();
  return okResponse(createTeacherToken(now), now);
}
