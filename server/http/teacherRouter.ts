// POST /api/teacher 요청을 op 값에 따라 알맞은 처리기로 보낸다. 로그인 말고는 모두 교사 토큰이 필요하다.
import { requireTeacher } from '../auth/teacherAuth.js';
import type { RepoDeps } from '../db/sessionRepository.js';
import { handleControl } from '../handlers/teacher/control.js';
import { handleLogin } from '../handlers/teacher/login.js';
import { handleCreateSession, handleDeleteSession, handleListSessions } from '../handlers/teacher/sessions.js';
import { handleTeacherState } from '../handlers/teacher/state.js';
import { parseTeacherRequest } from './parseTeacherRequest.js';
import { readJsonBody } from './readBody.js';
import { errorResponse } from './response.js';

export async function handleTeacherRequest(request: Request, getDeps: () => RepoDeps): Promise<Response> {
  try {
    const body = parseTeacherRequest(await readJsonBody(request));
    const deps = getDeps();

    if (body.op === 'login') return await handleLogin(deps, body.password);
    requireTeacher(request, deps.clock());

    switch (body.op) {
      case 'listSessions':
        return await handleListSessions(deps);
      case 'createSession':
        return await handleCreateSession(deps, body);
      case 'state':
        return await handleTeacherState(deps, body.sessionId);
      case 'deleteSession':
        return await handleDeleteSession(deps, body.sessionId);
      default:
        return await handleControl(deps, body);
    }
  } catch (error) {
    return errorResponse(error, Date.now());
  }
}
