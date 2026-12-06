// 요청 값 검사 도구. 정해진 칸만 허용하고, 모양이 틀리면 INVALID_INPUT으로 거절한다 (명세 15.1절).
import { GameError } from '../domain/errors.js';

export type Fields = Record<string, unknown>;

export const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{12}$/;
export const REQUEST_ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

function invalid(field: string): never {
  throw new GameError('INVALID_INPUT', `요청 값이 올바르지 않아요 (${field}).`);
}

/** 객체인지, 허용된 칸만 있는지 확인한다 */
export function asObject(value: unknown, allowedKeys: string[], field = 'body'): Fields {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) invalid(field);
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key)) invalid(`${field}.${key}`);
  }
  return value as Fields;
}

export function readString(fields: Fields, key: string, pattern?: RegExp, maxLength = 200): string {
  const value = fields[key];
  if (typeof value !== 'string' || value.length > maxLength) invalid(key);
  if (pattern && !pattern.test(value)) invalid(key);
  return value;
}

export function readInt(fields: Fields, key: string, min: number, max: number): number {
  const value = fields[key];
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) invalid(key);
  return value;
}

export function readBool(fields: Fields, key: string): boolean {
  const value = fields[key];
  if (typeof value !== 'boolean') invalid(key);
  return value;
}

export function readOneOf<T extends string>(fields: Fields, key: string, options: readonly T[]): T {
  const value = fields[key];
  if (typeof value !== 'string' || !options.includes(value as T)) invalid(key);
  return value as T;
}

/** 정해진 값들로만 이루어진 배열 (길이 검사는 게임 규칙에서 한다) */
export function readArrayOf<T extends string>(fields: Fields, key: string, options: readonly T[], maxLength: number): T[] {
  const value = fields[key];
  if (!Array.isArray(value) || value.length > maxLength) invalid(key);
  for (const item of value) {
    if (typeof item !== 'string' || !options.includes(item as T)) invalid(key);
  }
  return value as T[];
}
