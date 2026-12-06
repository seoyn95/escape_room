// POST /api/student 요청을 op 값에 따라 알맞은 처리기로 보낸다.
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
  try {
    const uid = studentUidFromRequest(request);
    const body = parseStudentRequest(await readJsonBody(request));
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
    return errorResponse(error, Date.now());
  }
}
