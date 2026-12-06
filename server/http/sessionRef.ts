import { createHash } from 'node:crypto';

export function sessionReference(sessionId: string): string {
  return createHash('sha256').update('analytics:' + sessionId).digest('hex').slice(0, 16);
}
