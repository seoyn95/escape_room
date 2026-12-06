// 교사 진행 조작: 전체 시작, 모둠 시작, 강제 PASS, 잠금 보조, 자리 회수, 수업 종료.
import type { TeacherRequest } from '../../../shared/api.js';
import { applyTimeouts } from '../../domain/progress.js';
import { assistLock, endSession, forcePass, revokeSlot, startAll, startGroup } from '../../domain/teacherActions.js';
import { mutateSession, type RepoDeps } from '../../db/sessionRepository.js';
import { okResponse } from '../../http/response.js';

type ControlRequest = Extract<
  TeacherRequest,
  { op: 'startAll' | 'startGroup' | 'forcePass' | 'assistLock' | 'revokeSlot' | 'endSession' }
>;

export async function handleControl(deps: RepoDeps, request: ControlRequest): Promise<Response> {
  const { value, now } = await mutateSession(deps, request.sessionId, (doc, now) => {
    applyTimeouts(doc, now);
    switch (request.op) {
      case 'startAll':
        return startAll(doc, now);
      case 'startGroup':
        startGroup(doc, request.groupId, now);
        return { done: true };
      case 'forcePass':
        forcePass(doc, request.groupId, request.reason, now);
        return { done: true };
      case 'assistLock':
        assistLock(doc, request.groupId, now);
        return { done: true };
      case 'revokeSlot':
        revokeSlot(doc, request.groupId, request.role);
        return { done: true };
      case 'endSession':
        endSession(doc, now);
        return { done: true };
    }
  });
  return okResponse(value, now);
}
