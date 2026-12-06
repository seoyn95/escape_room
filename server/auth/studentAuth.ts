// 학생 익명 인증.
// 학생 기기는 처음 접속할 때 무작위 열쇠 문자열(토큰)을 만들어 자기 기기에 보관하고,
// 요청마다 "Authorization: Bearer 토큰"으로 보낸다.
// 서버는 토큰을 그대로 저장하지 않고, 한 방향 변환(해시)한 값을 학생 번호(uid)로 쓴다.
import { createHash } from 'node:crypto';
import { GameError } from '../domain/errors.js';

const TOKEN_PATTERN = /^Bearer ([A-Za-z0-9_-]{20,100})$/;

export function studentUidFromRequest(request: Request): string {
  const header = request.headers.get('authorization') ?? '';
  const match = TOKEN_PATTERN.exec(header);
  if (!match) throw new GameError('AUTH_REQUIRED');
  return createHash('sha256').update(`student:${match[1]}`).digest('hex').slice(0, 32);
}
