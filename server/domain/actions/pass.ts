// PASS 요청, 동의, 거절, 취소 (명세 3.3절).
// 요청만으로는 PASS가 소모되지 않는다. 상대 역할이 동의해야 확정된다.
import type { ActionResult } from '../../../shared/api.js';
import { GAME_RULES } from '../../../shared/constants.js';
import { ensure } from '../errors.js';
import { touch } from '../model.js';
import { passMission } from '../progress.js';
import { activePassRequest, nextMission } from '../rules.js';
import { currentMission, type ActionContext } from './context.js';

export function requestPass(ctx: ActionContext, requestId: string): ActionResult {
  const { mission } = currentMission(ctx);
  ensure(!ctx.room.passUsed, 'PASS_ALREADY_USED');
  ensure(nextMission(mission) !== null, 'PASS_NOT_ALLOWED');

  const existing = activePassRequest(ctx.room, ctx.now);
  if (existing) {
    // 먼저 온 요청을 유지한다. 상대가 이미 요청했다면 동의 버튼을 쓰면 된다.
    return { outcome: 'PASS_PENDING', message: null };
  }

  ctx.room.passRequest = {
    id: requestId,
    mission,
    requester: ctx.role,
    expiresAt: ctx.now + GAME_RULES.passRequestMs,
  };
  touch(ctx.doc, ctx.room);
  return { outcome: 'PASS_REQUESTED', message: '친구의 동의를 기다리고 있어요.' };
}

export function acceptPass(ctx: ActionContext, passRequestId: string): ActionResult {
  const { mission } = currentMission(ctx);
  ensure(!ctx.room.passUsed, 'PASS_ALREADY_USED');
  const request = activePassRequest(ctx.room, ctx.now);
  ensure(request !== null && request.id === passRequestId && request.mission === mission, 'PASS_REQUEST_EXPIRED');
  ensure(request.requester !== ctx.role, 'FORBIDDEN', '내가 보낸 PASS 요청에는 친구가 동의해야 해요.');

  passMission(ctx.doc, ctx.room, ctx.now, 'STUDENTS', null);
  return { outcome: 'PASSED', message: 'PASS 사용 완료' };
}

export function declinePass(ctx: ActionContext, passRequestId: string): ActionResult {
  currentMission(ctx);
  const request = activePassRequest(ctx.room, ctx.now);
  ensure(request !== null && request.id === passRequestId, 'PASS_REQUEST_EXPIRED');
  ensure(request.requester !== ctx.role, 'FORBIDDEN', '내 요청은 취소 버튼으로 거둘 수 있어요.');

  ctx.room.passRequest = null;
  touch(ctx.doc, ctx.room);
  return { outcome: 'PASS_DECLINED', message: '계속 풀기로 했어요.' };
}

export function cancelPass(ctx: ActionContext, passRequestId: string): ActionResult {
  currentMission(ctx);
  const request = activePassRequest(ctx.room, ctx.now);
  ensure(request !== null && request.id === passRequestId, 'PASS_REQUEST_EXPIRED');
  ensure(request.requester === ctx.role, 'FORBIDDEN', '친구의 요청은 거절 버튼으로 답할 수 있어요.');

  ctx.room.passRequest = null;
  touch(ctx.doc, ctx.room);
  return { outcome: 'PASS_CANCELLED', message: 'PASS 요청을 취소했어요.' };
}
