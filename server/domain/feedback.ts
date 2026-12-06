// 오답 안내와 힌트 문구 (명세 6.4, 7.3, 8.3, S-05, v1.1 10.0절의 Figma 문구).
// 정답 자체를 알려 주는 문구는 쓰지 않는다.
import type { MissionId } from '../../shared/types.js';

export function puzzleWrongMessage(mission: MissionId, attempts: number): string {
  if (mission === 'M1') {
    return attempts >= 2
      ? '去 다음에는 어디에 가는지, 그다음 무엇을 하는지 말해요.'
      : '친구에게 받은 두 단어와 순서를 다시 확인하세요.';
  }
  if (mission === 'M2') {
    return '맞지 않는 칸이 있어요. 친구에게 순서를 다시 물어보세요.';
  }
  return '친구의 메시지와 세 항목을 다시 확인하세요.';
}

export const PUZZLE_HINTS: Record<MissionId, string> = {
  M1: '장소 카드는 하늘색, 할 일 카드는 주황색이에요. 去 다음에 장소, 그다음 할 일!',
  M2: '다리를 벌리고 타는 것은 骑, 좌석에 앉아서 타는 것은 坐를 생각해 보세요.',
  M3: '好极了는 그냥 좋다는 뜻일까요, 매우 좋다는 뜻일까요? 약속과 이동 정보도 다시 확인해요.',
};

export const LOCK_WRONG_MESSAGE = '번호가 달라요. 친구에게 비밀번호를 다시 확인하세요.';
export const LOCK_HINT = '친구가 얻은 번호를 왼쪽부터 세 자리 그대로 입력하세요.';

export const CORRECT_MESSAGES: Record<MissionId, string> = {
  M1: '편지 복원 성공!',
  M2: '장치 작동 성공!',
  M3: '맞는 기록을 찾았어요!',
};
