// 빌드한 화면 파일(dist)에 서버 전용 정답 데이터가 섞여 들어가지 않았는지 검사한다 (명세 I-21).
// 사용법: npm run build 뒤에 npm run check:bundle
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

// 서버 정답 파일에만 있는 표시와 칸 이름들
const FORBIDDEN = ['SERVER_ONLY_CONTENT_DO_NOT_SHIP', 'placeObject', 'actionObject', 'm3Correct', 'TEACHER_PASSWORD', 'UPSTASH_REDIS'];

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

const problems = [];
for (const file of listFiles(dist)) {
  if (!/\.(js|css|html|json|map)$/.test(file)) continue;
  const text = readFileSync(file, 'utf8');
  for (const word of FORBIDDEN) {
    if (text.includes(word)) problems.push(`${file.replace(root, '')}: "${word}" 포함`);
  }
}

if (problems.length > 0) {
  console.error('화면 번들 검사 실패:\n' + problems.join('\n'));
  process.exit(1);
}
console.log('화면 번들 검사 통과: 서버 전용 정답 데이터가 들어 있지 않습니다.');
