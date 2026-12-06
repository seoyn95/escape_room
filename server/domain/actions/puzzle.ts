import type { ActionResult, PuzzleAnswer } from '../../../shared/api.js';
import { GAME_RULES, RECORD_IDS, VERBS } from '../../../shared/constants.js';
import type { MissionId } from '../../../shared/types.js';
import { ensure, GameError } from '../errors.js';
import { CORRECT_MESSAGES, puzzleWrongMessage } from '../feedback.js';
import { touch } from '../model.js';
import { MISSION_ROLES } from '../rules.js';
import { currentMission, type ActionContext } from './context.js';
import { m1CluesFound } from './explore.js';

export function submitPuzzle(ctx: ActionContext, answer: PuzzleAnswer): ActionResult {
  const { mission, progress } = currentMission(ctx);

  ensure(answer.kind === mission, 'MISSION_MISMATCH');
  ensure(ctx.role === MISSION_ROLES[mission].decoder, 'WRONG_ROLE');
  ensure(ctx.room.phase === 'PUZZLE', 'GATE_CLOSED', '이미 답을 맞혔어요. 친구가 비밀번호를 입력하고 있어요.');
  ensure(isGateOpen(ctx, mission), 'GATE_CLOSED');
  checkAnswerShape(ctx, answer);

  if (progress.lastWrongPuzzleAt !== null) {
    const waited = ctx.now - progress.lastWrongPuzzleAt;
    if (waited < GAME_RULES.puzzleCooldownMs) {
      throw new GameError('COOLDOWN', undefined, GAME_RULES.puzzleCooldownMs - waited);
    }
  }

  if (isCorrect(ctx, answer)) {
    progress.decodedAt = ctx.now;
    ctx.room.phase = 'LOCK';
    touch(ctx.doc, ctx.room);
    return { outcome: 'CORRECT', message: CORRECT_MESSAGES[mission] };
  }

  progress.puzzleAttempts += 1;
  progress.lastWrongPuzzleAt = ctx.now;
  touch(ctx.doc, ctx.room);
  return { outcome: 'WRONG', message: puzzleWrongMessage(mission, progress.puzzleAttempts) };
}

export function isGateOpen(ctx: Pick<ActionContext, 'room' | 'content'>, mission: MissionId): boolean {
  const progress = ctx.room.missions[mission];
  if (mission === 'M1') return m1CluesFound(ctx) === 2;
  if (mission === 'M2') return progress.recordOpened;
  return progress.messagesOpened;
}

function checkAnswerShape(ctx: ActionContext, answer: PuzzleAnswer): void {
  if (answer.kind === 'M1') {
    const candidates = ctx.content.fixture.m1.candidates;
    const ok =
      answer.tokens.length === 2 &&
      answer.tokens.every((token) => candidates.includes(token)) &&
      answer.tokens[0] !== answer.tokens[1];
    ensure(ok, 'INVALID_INPUT', '카드 두 장을 골라 주세요.');
  } else if (answer.kind === 'M2') {
    const ok = answer.verbs.length === ctx.content.m2Verbs.length && answer.verbs.every((verb) => VERBS.includes(verb));
    ensure(ok, 'INVALID_INPUT', '세 칸을 모두 채워 주세요.');
  } else {
    ensure(RECORD_IDS.includes(answer.recordId), 'INVALID_INPUT', '기록 하나를 골라 주세요.');
  }
}

function isCorrect(ctx: ActionContext, answer: PuzzleAnswer): boolean {
  if (answer.kind === 'M1') {
    const { place, action } = ctx.content.fixture.m1;
    return answer.tokens[0] === place && answer.tokens[1] === action;
  }
  if (answer.kind === 'M2') {
    return answer.verbs.every((verb, index) => verb === ctx.content.m2Verbs[index]);
  }
  return answer.recordId === ctx.content.m3Correct.id;
}
