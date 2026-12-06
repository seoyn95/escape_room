// 학생의 게임 행동 하나를 처리하는 입구 (명세 14.2, 14.5절).
// 순서: 자리 확인 → 같은 요청인지 확인 → 진행 상태 확인 → 행동 처리 → 처리 기록 저장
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
  // 1. 이 자리의 주인인가
  const { room, role } = requireMember(doc, uid, envelope.membershipEpoch);

  // 2. 같은 요청을 다시 보낸 것인가 (응답을 못 받아 재시도한 경우)
  const digest = JSON.stringify({ uid, epoch: envelope.membershipEpoch, mission: envelope.expectedMission, action: envelope.action });
  const previous = room.processed[envelope.requestId];
  if (previous) {
    ensure(previous.digest === digest, 'REQUEST_ID_CONFLICT');
    return { result: previous.result, revision: room.revision };
  }

  // 3. 지금 게임이 진행 중이고, 화면이 보고 있던 미션이 맞는가
  ensure(room.status !== 'LOBBY', 'NOT_READY', '선생님이 시작하면 게임이 시작됩니다.');
  ensure(room.status !== 'TIMEOUT', 'TIME_EXPIRED');
  ensure(room.status === 'ACTIVE', 'GAME_TERMINAL');
  ensure(envelope.expectedMission === room.currentMission, 'MISSION_MISMATCH');
  ensure(envelope.expectedRevision <= room.revision, 'STALE_STATE');
  ensure(Object.keys(room.processed).length < MAX_PROCESSED_PER_ROOM, 'RATE_LIMIT');

  // 4. 행동 처리
  const ctx: ActionContext = { doc, room, role, content: getGroupContent(room.groupId), now };
  const result = dispatch(ctx, envelope.action, envelope.requestId);

  // 5. 처리 기록 (같은 요청이 다시 오면 같은 결과를 돌려준다)
  room.processed[envelope.requestId] = { digest, result };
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
