// 탐색 역할의 행동: M1 사물 조사, M2 기록 펼치기, M3 메시지 확인.
import type { ActionResult } from '../../../shared/api.js';
import type { ObjectId } from '../../../shared/types.js';
import { ensure } from '../errors.js';
import { touch } from '../model.js';
import { MISSION_ROLES } from '../rules.js';
import { currentMission, type ActionContext } from './context.js';

export function discoverObject(ctx: ActionContext, objectId: ObjectId): ActionResult {
  const { mission, progress } = currentMission(ctx);
  ensure(mission === 'M1', 'MISSION_MISMATCH');
  ensure(ctx.room.phase === 'PUZZLE', 'GATE_CLOSED');
  ensure(ctx.role === MISSION_ROLES.M1.explorer, 'WRONG_ROLE');

  const m1 = ctx.content.fixture.m1;
  const isClue = objectId === m1.placeObject || objectId === m1.actionObject;

  // 같은 사물을 다시 누르면 결과만 다시 보여 주고 상태는 그대로 둔다.
  if (progress.discoveredObjects.includes(objectId)) {
    return { outcome: 'ALREADY', message: null };
  }
  progress.discoveredObjects.push(objectId);
  touch(ctx.doc, ctx.room);
  return { outcome: isClue ? 'FOUND' : 'NOTHING', message: null };
}

export function openRecord(ctx: ActionContext): ActionResult {
  const { mission, progress } = currentMission(ctx);
  ensure(mission === 'M2', 'MISSION_MISMATCH');
  ensure(ctx.room.phase === 'PUZZLE', 'GATE_CLOSED');
  ensure(ctx.role === MISSION_ROLES.M2.explorer, 'WRONG_ROLE');

  if (progress.recordOpened) return { outcome: 'ALREADY', message: null };
  progress.recordOpened = true;
  touch(ctx.doc, ctx.room);
  return { outcome: 'OPENED', message: null };
}

export function openMessages(ctx: ActionContext): ActionResult {
  const { mission, progress } = currentMission(ctx);
  ensure(mission === 'M3', 'MISSION_MISMATCH');
  ensure(ctx.room.phase === 'PUZZLE', 'GATE_CLOSED');
  ensure(ctx.role === MISSION_ROLES.M3.explorer, 'WRONG_ROLE');

  if (progress.messagesOpened) return { outcome: 'ALREADY', message: null };
  progress.messagesOpened = true;
  touch(ctx.doc, ctx.room);
  return { outcome: 'OPENED', message: null };
}

/** M1에서 A가 단서 두 개를 모두 찾았는가 */
export function m1CluesFound(ctx: Pick<ActionContext, 'room' | 'content'>): number {
  const { placeObject, actionObject } = ctx.content.fixture.m1;
  const found = ctx.room.missions.M1.discoveredObjects;
  return [placeObject, actionObject].filter((id) => found.includes(id)).length;
}
