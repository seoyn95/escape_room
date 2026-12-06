import { defaultDeps } from '../server/http/defaultDeps.js';
import { handleTeacherRequest } from '../server/http/teacherRouter.js';

export async function POST(request: Request): Promise<Response> {
  return handleTeacherRequest(request, defaultDeps);
}
