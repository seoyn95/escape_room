// 폴더 경계와 표기 규칙 검사.
// 1. 화면 코드(src)는 서버 코드(server, api)를 불러오지 않는다 (명세 12.3절: 정답 유출 방지)
// 2. shared 폴더도 서버 코드를 불러오지 않는다
// 3. 화면에 보이는 글과 코드에 가운뎃점을 쓰지 않는다 (사용자 표기 규칙)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..');

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

const sourceFiles = (folder: string) => listFiles(join(root, folder)).filter((f) => /\.(ts|tsx|css)$/.test(f));

describe('폴더 경계', () => {
  it('src 화면 코드는 server, api 폴더를 불러오지 않는다', () => {
    const offenders = sourceFiles('src').filter((file) => /from\s+['"][./]*\/?(server|api)\//.test(readFileSync(file, 'utf8')));
    expect(offenders.map((f) => relative(root, f))).toEqual([]);
  });

  it('shared 폴더는 server, src 폴더를 불러오지 않는다', () => {
    const offenders = sourceFiles('shared').filter((file) => /from\s+['"]\.\.\/(server|src)\//.test(readFileSync(file, 'utf8')));
    expect(offenders.map((f) => relative(root, f))).toEqual([]);
  });

  it('server, api, shared의 상대 경로 불러오기는 .js로 끝난다 (Vercel 실행 환경 규칙)', () => {
    const offenders: string[] = [];
    for (const file of [...sourceFiles('server'), ...sourceFiles('api'), ...sourceFiles('shared')]) {
      const text = readFileSync(file, 'utf8');
      for (const match of text.matchAll(/^import\s+(?!type\b)[^'"]*from\s+['"](\.[^'"]+)['"]/gm)) {
        if (!match[1].endsWith('.js')) offenders.push(`${relative(root, file)}: ${match[1]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe('표기 규칙', () => {
  it('어떤 소스 파일에도 가운뎃점이 없다', () => {
    const files = [...sourceFiles('src'), ...sourceFiles('server'), ...sourceFiles('shared'), ...sourceFiles('api')];
    const offenders = files.filter((file) => readFileSync(file, 'utf8').includes(String.fromCharCode(0xb7)));
    expect(offenders.map((f) => relative(root, f))).toEqual([]);
  });
});
