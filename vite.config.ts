import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { devApiPlugin } from './scripts/devApiPlugin.js';

// 서버 코드가 읽는 환경변수 (.env.local 에 넣어 두면 개발 서버에서도 쓴다)
const SERVER_ENV_KEYS = [
  'TEACHER_PASSWORD',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
  'KV_REST_API_URL',
  'KV_REST_API_TOKEN',
];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const key of SERVER_ENV_KEYS) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }

  return {
    plugins: [react(), devApiPlugin()],
    server: { host: true },
    test: {
      include: ['tests/**/*.test.ts'],
      environment: 'node',
    },
  };
});
