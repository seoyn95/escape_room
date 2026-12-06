// 화면 쪽에서 쓰는 역할 도우미. 미션별 비밀번호 입력 역할은 명세 14.1절 표와 같다.
import type { MissionId, Role } from '../../../shared/types';

const LOCKER: Record<MissionId, Role> = { M1: 'A', M2: 'B', M3: 'A' };

export function lockerOf(mission: MissionId): Role {
  return LOCKER[mission];
}

export function otherRoleOf(role: Role): Role {
  return role === 'A' ? 'B' : 'A';
}
