// 화면과 서버가 함께 쓰는 고정 값. 정답이나 비밀번호는 절대 넣지 않는다.

export const ROLES = ['A', 'B'] as const;
export const GROUP_IDS = ['g1', 'g2', 'g3', 'g4', 'g5'] as const;
export const MISSION_IDS = ['M1', 'M2', 'M3'] as const;
export const OBJECT_IDS = ['clock', 'bag', 'plant', 'chest'] as const;
export const VERBS = ['RIDE', 'SIT'] as const;
export const RECORD_IDS = ['A', 'B'] as const;
export const ACTIVITY_DURATIONS_SEC = [300, 360, 420, 480, 540, 600] as const;

export const GAME_RULES = {
  /** PASS 요청이 상대 화면에 떠 있는 시간 */
  passRequestMs: 15_000,
  /** 문제 오답 뒤 다시 제출하기까지 기다리는 시간 */
  puzzleCooldownMs: 2_000,
  /** 비밀번호 오답 뒤 다시 제출하기까지 기다리는 시간 */
  lockCooldownMs: 1_000,
  /** 이 횟수만큼 틀리면 힌트를 열 수 있다 */
  hintAfterWrong: 2,
  defaultDurationSec: ACTIVITY_DURATIONS_SEC[0],
  minGroups: 1,
  maxGroups: 5,
  defaultGroups: 4,
} as const;

/** 'g3' → 3 */
export function groupNumber(groupId: string): number {
  return Number(groupId.slice(1));
}
