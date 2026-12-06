// 요청 본문(JSON) 읽기. 너무 크거나 JSON이 아니면 거절한다.
import { GameError } from '../domain/errors.js';

const MAX_BODY_BYTES = 16 * 1024;

export async function readJsonBody(request: Request): Promise<unknown> {
  if (request.method !== 'POST') throw new GameError('INVALID_INPUT', 'POST 요청만 받아요.');
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) throw new GameError('INVALID_INPUT', 'JSON 요청만 받아요.');

  const text = await request.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_BODY_BYTES) throw new GameError('INVALID_INPUT', '요청이 너무 커요.');
  try {
    return JSON.parse(text);
  } catch {
    throw new GameError('INVALID_INPUT', 'JSON 형식이 아니에요.');
  }
}
