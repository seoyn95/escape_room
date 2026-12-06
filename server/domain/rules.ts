// 미션별 역할 표와 진행 규칙 (명세 3절, 14.1절).
import type { MissionId, Role } from '../../shared/types.js';
import type { RoomState } from './model.js';

interface MissionRoles {
  /** 사물 조사, 기록 펼치기, 메시지 확인 */
  explorer: Role;
  /** 문장 조립, 동사 입력, 장부 선택 */
  decoder: Role;
  /** 비밀번호 입력 */
  locker: Role;
}

export const MISSION_ROLES: Record<MissionId, MissionRoles> = {
  M1: { explorer: 'A', decoder: 'B', locker: 'A' },
  M2: { explorer: 'B', decoder: 'A', locker: 'B' },
  M3: { explorer: 'A', decoder: 'B', locker: 'A' },
};

export function nextMission(mission: MissionId): MissionId | null {
  if (mission === 'M1') return 'M2';
  if (mission === 'M2') return 'M3';
  return null;
}

export function otherRole(role: Role): Role {
  return role === 'A' ? 'B' : 'A';
}

export function isTerminal(room: RoomState): boolean {
  return room.status === 'SUCCESS' || room.status === 'TIMEOUT' || room.status === 'ENDED';
}

export function countKeys(room: RoomState): number {
  return Object.values(room.missions).filter((m) => m.status === 'SOLVED').length;
}

export function countPasses(room: RoomState): number {
  return Object.values(room.missions).filter((m) => m.status === 'PASSED').length;
}

/** 두 역할 모두 들어와서 준비를 눌렀는가 */
export function bothReady(room: RoomState): boolean {
  return Boolean(room.members.A?.ready && room.members.B?.ready);
}

/** 지금 보이는 PASS 요청 (시간이 지난 요청은 없는 것으로 본다) */
export function activePassRequest(room: RoomState, now: number) {
  if (room.passRequest && room.passRequest.expiresAt > now) return room.passRequest;
  return null;
}
