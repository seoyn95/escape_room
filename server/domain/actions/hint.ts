// 힌트 열기. 두 번 이상 틀린 사람만 열 수 있고, 정답을 알려 주지는 않는다 (명세 F-24).
import type { ActionResult } from '../../../shared/api.js';
import { GAME_RULES } from '../../../shared/constants.js';
import { ensure } from '../errors.js';
import { LOCK_HINT, PUZZLE_HINTS } from '../feedback.js';
import { touch } from '../model.js';
import { MISSION_ROLES } from '../rules.js';
import { currentMission, type ActionContext } from './context.js';

export function useHint(ctx: ActionContext, target: 'puzzle' | 'lock'): ActionResult {
  const { mission, progress } = currentMission(ctx);

  if (target === 'puzzle') {
    ensure(ctx.room.phase === 'PUZZLE', 'GATE_CLOSED');
    ensure(ctx.role === MISSION_ROLES[mission].decoder, 'WRONG_ROLE');
    ensure(progress.puzzleAttempts >= GAME_RULES.hintAfterWrong, 'GATE_CLOSED', '두 번 틀리면 힌트를 열 수 있어요.');
    if (!progress.puzzleHintUsed) {
      progress.puzzleHintUsed = true;
      touch(ctx.doc, ctx.room);
    }
    return { outcome: 'HINT_SHOWN', message: PUZZLE_HINTS[mission] };
  }

  ensure(ctx.room.phase === 'LOCK', 'GATE_CLOSED');
  ensure(ctx.role === MISSION_ROLES[mission].locker, 'WRONG_ROLE');
  ensure(progress.lockAttempts >= GAME_RULES.hintAfterWrong, 'GATE_CLOSED', '두 번 틀리면 힌트를 열 수 있어요.');
  if (!progress.lockHintUsed) {
    progress.lockHintUsed = true;
    touch(ctx.doc, ctx.room);
  }
  return { outcome: 'HINT_SHOWN', message: LOCK_HINT };
}
