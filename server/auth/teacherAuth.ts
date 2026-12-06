import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { GameError, OperationalError } from '../domain/errors.js';

const TOKEN_LIFETIME_MS = 12 * 60 * 60 * 1000;
export const DEV_DEFAULT_PASSWORD = 'teacher1234';

export function getTeacherPassword(): string {
  const password = process.env.TEACHER_PASSWORD;
  if (password && password.length > 0) return password;
  if (process.env.VERCEL) {
    throw new OperationalError('TEACHER_PASSWORD_NOT_CONFIGURED');
  }
  return DEV_DEFAULT_PASSWORD;
}

export function isTeacherPassword(input: string): boolean {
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
