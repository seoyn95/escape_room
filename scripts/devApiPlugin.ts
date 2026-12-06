import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';

const ROUTES: Record<string, string> = {
  '/api/student': '/api/student.ts',
  '/api/teacher': '/api/teacher.ts',
};

export function devApiPlugin(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '').split('?')[0];
        const modulePath = ROUTES[path];
        if (!modulePath) return next();

        try {
          const request = new Request(`http://localhost${req.url}`, {
            method: req.method,
            headers: toHeaders(req),
            body: req.method === 'POST' ? await readBody(req) : undefined,
          });
          const mod = (await server.ssrLoadModule(modulePath)) as { POST: (request: Request) => Promise<Response> };
          const response = await mod.POST(request);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(await response.text());
        } catch (error) {
          console.error('[dev-api]', error);
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false, serverNow: Date.now(), error: { code: 'SERVER_ERROR', message: '개발 서버 오류' } }));
        }
      });
    },
  };
}

function toHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value);
  }
  return headers;
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8');
}
