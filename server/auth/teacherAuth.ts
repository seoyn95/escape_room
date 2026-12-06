// 교사 인증. 비밀번호는 Vercel 환경변수 TEACHER_PASSWORD 에만 둔다.
// 로그인하면 12시간짜리 교사 토큰을 준다. 토큰은 서버만 만들 수 있는 서명이 붙어 있어 위조할 수 없다.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { GameError } from '../domain/errors.js';

const TOKEN_LIFETIME_MS = 12 * 60 * 60 * 1000;
/** 내 컴퓨터에서 개발할 때만 쓰는 기본 비밀번호. 배포 환경에서는 쓰지 않는다. */
export const DEV_DEFAULT_PASSWORD = 'teacher1234';

export function getTeacherPassword(): string {
  const password = process.env.TEACHER_PASSWORD;
  if (password && password.length > 0) return password;
  if (process.env.VERCEL) {
    throw new Error('TEACHER_PASSWORD 환경변수가 없습니다. Vercel 프로젝트 설정에서 추가하세요.');
  }
  return DEV_DEFAULT_PASSWORD;
}

export function isTeacherPassword(input: string): boolean {
  // 길이가 달라도 같은 시간 안에 비교하도록, 양쪽을 같은 길이의 해시로 바꿔 비교한다.
  const a = createHash('sha256').update(input).digest();
  const b = createHash('sha256').update(getTeacherPassword()).digest();
  return timingSafeEqual(a, b);
}

export function createTeacherToken(now: number): { token: string; expiresAt: number } {
  const expiresAt = now + TOKEN_LIFETIME_MS;
  return { token: `${expiresAt}.${sign(String(expiresAt))}`, expiresAt };
}

export function requireTeacher(request: Request, now: number): void {
  const header = request.headers.get('authorization') ?? '';
  const match = /^Bearer (\d{13})\.([A-Za-z0-9_-]{43})$/.exec(header);
  if (!match) throw new GameError('AUTH_REQUIRED', '교사 로그인이 필요해요.');
  const [, expiresAtText, signature] = match;
  const expected = sign(expiresAtText);
  const valid = timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!valid || Number(expiresAtText) <= now) {
    throw new GameError('AUTH_REQUIRED', '교사 로그인이 만료되었어요. 다시 로그인하세요.');
  }
}

function sign(text: string): string {
  return createHmac('sha256', `teacher-token:${getTeacherPassword()}`).update(text).digest('base64url');
}
