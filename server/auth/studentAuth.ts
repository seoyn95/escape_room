import { createHash } from 'node:crypto';
import { GameError } from '../domain/errors.js';

const TOKEN_PATTERN = /^Bearer ([A-Za-z0-9_-]{20,100})$/;

export function studentUidFromRequest(request: Request): string {
  const header = request.headers.get('authorization') ?? '';
  const match = TOKEN_PATTERN.exec(header);
  if (!match) throw new GameError('AUTH_REQUIRED');
  return createHash('sha256').update(`student:${match[1]}`).digest('hex').slice(0, 32);
}
