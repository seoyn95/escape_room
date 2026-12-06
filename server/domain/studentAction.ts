import type { ActionEnvelope, ActionResult, StudentAction } from '../../shared/api.js';
import { getGroupContent } from '../content/groupContent.js';
import type { ActionContext } from './actions/context.js';
import { discoverObject, openMessages, openRecord } from './actions/explore.js';
import { useHint } from './actions/hint.js';
import { submitLock } from './actions/lock.js';
import { acceptPass, cancelPass, declinePass, requestPass } from './actions/pass.js';
import { submitPuzzle } from './actions/puzzle.js';
import { ensure, GameError } from './errors.js';
import { MAX_PROCESSED_PER_ROOM, type SessionDoc } from './model.js';
import { requireMember } from './membership.js';

export interface StudentActionOutput {
  result: ActionResult;
  revision: number;
}

export function runStudentAction(doc: SessionDoc, uid: string, envelope: ActionEnvelope, now: number): StudentActionOutput {
  const { room, role } = requireMember(doc, uid, envelope.membershipEpoch);

  const digest = JSON.stringify({ uid, epoch: envelope.membershipEpoch, mission: envelope.expectedMission, action: envelope.action });
  const previous = room.processed[envelope.requestId];
  if (previous) {
    ensure(previous.digest === digest, 'REQUEST_ID_CONFLICT');
    return { result: previous.result, revision: room.revision };
  }

  ensure(room.status !== 'LOBBY', 'NOT_READY', '선생님이 시작하면 게임이 시작됩니다.');
  ensure(room.status !== 'TIMEOUT', 'TIME_EXPIRED');
  ensure(room.status === 'ACTIVE', 'GAME_TERMINAL');
  ensure(envelope.expectedMission === room.currentMission, 'MISSION_MISMATCH');
  ensure(envelope.expectedRevision <= room.revision, 'STALE_STATE');
  ensure(Object.keys(room.processed).length < MAX_PROCESSED_PER_ROOM, 'RATE_LIMIT');

  const ctx: ActionContext = { doc, room, role, content: getGroupContent(room.groupId), now };
  const result = dispatch(ctx, envelope.action, envelope.requestId);

  room.processed[envelope.requestId] = {
    digest,
    result,
    event: { at: now, role, mission: envelope.expectedMission, action: envelope.action.type },
  };
  return { result, revision: room.revision };
}

function dispatch(ctx: ActionContext, action: StudentAction, requestId: string): ActionResult {
  switch (action.type) {
    case 'DISCOVER_OBJECT':
      return discoverObject(ctx, action.objectId);
    case 'OPEN_RECORD':
      return openRecord(ctx);
    case 'OPEN_MESSAGES':
      return openMessages(ctx);
    case 'SUBMIT_PUZZLE':
      return submitPuzzle(ctx, action.answer);
    case 'SUBMIT_LOCK':
      return submitLock(ctx, action.pin);
    case 'REQUEST_PASS':
      return requestPass(ctx, requestId);
    case 'ACCEPT_PASS':
      return acceptPass(ctx, action.passRequestId);
    case 'DECLINE_PASS':
      return declinePass(ctx, action.passRequestId);
    case 'CANCEL_PASS':
      return cancelPass(ctx, action.passRequestId);
    case 'USE_HINT':
      return useHint(ctx, action.target);
    default:
      throw new GameError('INVALID_INPUT');
  }
}
