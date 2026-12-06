// 화면에 보이는 이름표 (Figma 최종 디자인 문구, 명세 10.0절).
import type { MissionId, MissionStatus, ObjectId, Role, VehicleId } from '../../shared/types';

export const GAME_TITLE = '숲속 비밀의 방';

export const OBJECT_LABELS: Record<ObjectId, { name: string; scene: 'clock' | 'bag' | 'plant' | 'chest' }> = {
  clock: { name: '시계', scene: 'clock' },
  bag: { name: '가방', scene: 'bag' },
  plant: { name: '화분', scene: 'plant' },
  chest: { name: '상자', scene: 'chest' },
};

/** 사물을 조사했는데 단서가 없을 때의 말풍선 제목 */
export const EMPTY_OBJECT_TITLES: Record<ObjectId, string> = {
  clock: '째깍째깍… 여기에는 단서가 없어요',
  bag: '가방 안에는 단서가 없어요',
  plant: '화분에는 단서가 없어요',
  chest: '아직 상자를 열 수 없어요',
};

/** 교통수단 그림(vehicles.webp)에서의 위치: 4등분한 칸 번호 */
export const VEHICLE_SPRITE_INDEX: Record<VehicleId, number> = {
  bike: 0,
  subway: 1,
  ebike: 2,
  bus: 3,
};

/** 상단 정보판의 미션 이름 */
export const MISSION_HUD_NAMES: Record<MissionId, string> = {
  M1: '01 비밀 편지',
  M2: '02 교통수단',
  M3: '03 비밀 기록',
};

/** 결과 칩에 쓰는 짧은 이름 */
export const MISSION_SHORT: Record<MissionId, string> = {
  M1: '① 편지',
  M2: '② 제어실',
  M3: '③ 기록',
};

export const MISSION_STATUS_LABELS: Record<MissionStatus, string> = {
  NOT_REACHED: '미진입',
  IN_PROGRESS: '미완료',
  SOLVED: '해결',
  PASSED: 'PASS',
};

/** 잠금장치 이름 (S-05) */
export const LOCK_NAMES: Record<MissionId, { name: string; nameWithObject: string; scene: 'chest' | 'workshop' | 'safe' }> = {
  M1: { name: '상자', nameWithObject: '상자를', scene: 'chest' },
  M2: { name: '제어실 문', nameWithObject: '제어실 문을', scene: 'workshop' },
  M3: { name: '금고', nameWithObject: '금고를', scene: 'safe' },
};

export function teamName(role: Role): string {
  return `${role}팀`;
}
