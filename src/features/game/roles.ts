import type { MissionId, Role } from '../../../shared/types';

const LOCKER: Record<MissionId, Role> = { M1: 'A', M2: 'B', M3: 'A' };

export function lockerOf(mission: MissionId): Role {
  return LOCKER[mission];
}

export function otherRoleOf(role: Role): Role {
  return role === 'A' ? 'B' : 'A';
}
