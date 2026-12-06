// M1 방 그림(room.webp) 위에서 조사 지점의 위치. 그림 크기에 대한 % (가로, 세로).
// Figma 2-01 화면의 위치를 그림 기준으로 바꾼 값이다. 그림이 바뀌면 이 숫자만 고친다.
import type { ObjectId } from '../../shared/types';

export const ROOM_OBJECT_POSITIONS: Record<ObjectId, { x: number; y: number }> = {
  clock: { x: 76.5, y: 20.3 },
  plant: { x: 51.1, y: 46.0 },
  chest: { x: 76.5, y: 49.6 },
  bag: { x: 30.0, y: 61.1 },
};
