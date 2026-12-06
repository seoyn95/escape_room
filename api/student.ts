import { defaultDeps } from '../server/http/defaultDeps.js';
import { handleStudentRequest } from '../server/http/studentRouter.js';

export async function POST(request: Request): Promise<Response> {
  return handleStudentRequest(request, defaultDeps);
}
