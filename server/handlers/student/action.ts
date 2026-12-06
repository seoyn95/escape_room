// 게임 안 행동 (사물 조사, 정답 제출, 비밀번호, PASS, 힌트).
// 응답에는 결과와 안내 문구만 담는다. 비밀번호는 응답이 아니라 다음 상태 요청의 역할 화면으로 받는다 (명세 15.3절).
import type { ActionEnvelope } from '../../../shared/api.js';
import { applyTimeouts } from '../../domain/progress.js';
import { runStudentAction } from '../../domain/studentAction.js';
import { mutateSession, type RepoDeps } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';
import { ensureNotExpired } from '../common.js';

export async function handleAction(deps: RepoDeps, uid: string, input: { sessionId: string; envelope: ActionEnvelope }): Promise<Response> {
  const { value, now } = await mutateSession(deps, input.sessionId, (doc, now) => {
    ensureNotExpired(doc, now);
    applyTimeouts(doc, now);
    return runStudentAction(doc, uid, input.envelope, now);
  });
  return okResponse(value.result, now, value.revision);
}
