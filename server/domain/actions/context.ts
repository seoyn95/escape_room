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

export function currentMission(ctx: ActionContext): { mission: MissionId; progress: MissionProgress } {
  const mission = ctx.room.currentMission;
  ensure(ctx.room.status === 'ACTIVE' && mission !== null, 'GAME_TERMINAL');
  return { mission, progress: ctx.room.missions[mission] };
}
