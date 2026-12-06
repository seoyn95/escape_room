import type { StudentRequest } from '../../shared/api.js';
import { studentUidFromRequest } from '../auth/studentAuth.js';
import type { RepoDeps } from '../db/sessionRepository.js';
import { handleAction } from '../handlers/student/action.js';
import { handleEntry } from '../handlers/student/entry.js';
import { handleJoin } from '../handlers/student/join.js';
import { handleLeave } from '../handlers/student/leave.js';
import { handleReady } from '../handlers/student/ready.js';
import { handleState } from '../handlers/student/state.js';
import { parseStudentRequest } from './parseStudentRequest.js';
import { readJsonBody } from './readBody.js';
import { errorResponse } from './response.js';

export async function handleStudentRequest(request: Request, getDeps: () => RepoDeps): Promise<Response> {
  const startedAt = Date.now();
  let body: StudentRequest | undefined;
  try {
    const uid = studentUidFromRequest(request);
    body = parseStudentRequest(await readJsonBody(request));
    const deps = getDeps();

    switch (body.op) {
      case 'entry':
        return await handleEntry(deps, uid, body.sessionId);
      case 'join':
        return await handleJoin(deps, uid, body);
      case 'leave':
        return await handleLeave(deps, uid, body);
      case 'ready':
        return await handleReady(deps, uid, body);
      case 'state':
        return await handleState(deps, uid, body.sessionId);
      case 'action':
        return await handleAction(deps, uid, body);
    }
  } catch (error) {
    return errorResponse(error, Date.now(), {
      route: 'student', startedAt, operation: body?.op, sessionId: body?.sessionId,
      action: body?.op === 'action' ? body.envelope.action.type : undefined,
    });
  }
}
