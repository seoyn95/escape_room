// Vercel 서버 함수 입구: POST /api/student
import { defaultDeps } from '../server/http/defaultDeps.js';
import { handleStudentRequest } from '../server/http/studentRouter.js';

export async function POST(request: Request): Promise<Response> {
  return handleStudentRequest(request, defaultDeps);
}
