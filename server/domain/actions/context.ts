// 학생 행동 하나를 처리할 때 함께 넘기는 정보 묶음.
import type { MissionId, Role } from '../../../shared/types.js';
import type { GroupContent } from '../../content/groupContent.js';
import { ensure } from '../errors.js';
import type { MissionProgress, RoomState, SessionDoc } from '../model.js';

export interface ActionContext {
  doc: SessionDoc;
  room: RoomState;
  role: Role;
  content: GroupContent;
  now: number;
}

/** 진행 중인 미션과 그 진행 상태. 진행 중이 아니면 거절한다. */
export function currentMission(ctx: ActionContext): { mission: MissionId; progress: MissionProgress } {
  const mission = ctx.room.currentMission;
  ensure(ctx.room.status === 'ACTIVE' && mission !== null, 'GAME_TERMINAL');
  return { mission, progress: ctx.room.missions[mission] };
}
