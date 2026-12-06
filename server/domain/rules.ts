import type { MissionId, Role } from '../../shared/types.js';
import type { RoomState } from './model.js';

interface MissionRoles {
  explorer: Role;
  decoder: Role;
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

export function bothReady(room: RoomState): boolean {
  return Boolean(room.members.A?.ready && room.members.B?.ready);
}

export function activePassRequest(room: RoomState, now: number) {
  if (room.passRequest && room.passRequest.expiresAt > now) return room.passRequest;
  return null;
}
