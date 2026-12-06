import { execSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, '.tmp-server-check');

rmSync(outDir, { recursive: true, force: true });
execSync('npx tsc -p scripts/tsconfig.server-emit.json', { cwd: root, stdio: 'inherit', shell: true });
writeFileSync(join(outDir, 'package.json'), '{ "type": "module" }');

try {
  const student = await import(pathToFileURL(join(outDir, 'api', 'student.js')).href);
  const teacher = await import(pathToFileURL(join(outDir, 'api', 'teacher.js')).href);

  const post = (handler, body, token) =>
    handler.POST(
      new Request('http://local/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
      }),
    );

  const login = await (await post(teacher, { op: 'login', password: 'teacher1234' })).json();
  if (!login.ok) throw new Error('교사 로그인 실패');
  const created = await (await post(teacher, { op: 'createSession', title: '확인', groupCount: 1, durationSec: 300, requestId: 'check-0001' }, login.data.token)).json();
  if (!created.ok) throw new Error('수업 생성 실패');
  const entry = await (await post(student, { op: 'entry', sessionId: created.data.sessionId }, 'device-token-check-000000')).json();
  if (!entry.ok) throw new Error('입장 정보 실패');

  console.log('서버 실행 확인 통과: 로그인, 수업 생성, 입장 정보 모두 정상');
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
