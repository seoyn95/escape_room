// 잠금 역할의 비밀번호 입력 (명세 6.5, 7.5, 8.3절).
import type { ActionResult } from '../../../shared/api.js';
import { GAME_RULES } from '../../../shared/constants.js';
import type { MissionId } from '../../../shared/types.js';
import type { GroupContent } from '../../content/groupContent.js';
import { ensure, GameError } from '../errors.js';
import { LOCK_WRONG_MESSAGE } from '../feedback.js';
import { touch } from '../model.js';
import { completeMission } from '../progress.js';
import { MISSION_ROLES } from '../rules.js';
import { currentMission, type ActionContext } from './context.js';

export function submitLock(ctx: ActionContext, pin: string): ActionResult {
  const { mission, progress } = currentMission(ctx);

  ensure(ctx.role === MISSION_ROLES[mission].locker, 'WRONG_ROLE');
  ensure(ctx.room.phase === 'LOCK', 'GATE_CLOSED', '친구가 문제를 풀면 열 수 있어요.');
  ensure(/^[0-9]{3}$/.test(pin), 'INVALID_INPUT', '숫자 세 자리를 입력하세요.');

  if (progress.lastWrongLockAt !== null) {
    const waited = ctx.now - progress.lastWrongLockAt;
    if (waited < GAME_RULES.lockCooldownMs) {
      throw new GameError('COOLDOWN', undefined, GAME_RULES.lockCooldownMs - waited);
    }
  }

  if (pin === lockCode(ctx.content, mission)) {
    completeMission(ctx.doc, ctx.room, ctx.now, false);
    return { outcome: 'SOLVED', message: '열쇠 획득!' };
  }

  progress.lockAttempts += 1;
  progress.lastWrongLockAt = ctx.now;
  touch(ctx.doc, ctx.room);
  return { outcome: 'WRONG', message: LOCK_WRONG_MESSAGE };
}

/** 미션별 정답 비밀번호 */
export function lockCode(content: GroupContent, mission: MissionId): string {
  if (mission === 'M1') return content.fixture.m1.code;
  if (mission === 'M2') return content.fixture.m2.code;
  return content.m3Correct.code;
}
