
export const ROLES = ['A', 'B'] as const;
export const GROUP_IDS = ['g1', 'g2', 'g3', 'g4', 'g5'] as const;
export const MISSION_IDS = ['M1', 'M2', 'M3'] as const;
export const OBJECT_IDS = ['clock', 'bag', 'plant', 'chest'] as const;
export const VERBS = ['RIDE', 'SIT'] as const;
export const RECORD_IDS = ['A', 'B'] as const;
export const ACTIVITY_DURATIONS_SEC = [300, 360, 420, 480, 540, 600] as const;

export const GAME_RULES = {
  passRequestMs: 15_000,
  puzzleCooldownMs: 2_000,
  lockCooldownMs: 1_000,
  hintAfterWrong: 2,
  defaultDurationSec: ACTIVITY_DURATIONS_SEC[0],
  minGroups: 1,
  maxGroups: 5,
  defaultGroups: 4,
} as const;

export function groupNumber(groupId: string): number {
  return Number(groupId.slice(1));
}
