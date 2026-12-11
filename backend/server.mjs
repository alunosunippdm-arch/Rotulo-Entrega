import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { openStore, credentials } from './database.mjs';
import { makeHandler } from './ai.ts';
import { makeProductHandler } from './product-explanation.ts';
import { openPostgresStore } from './postgres.mjs';
import { LibraryError, parseOperation } from '../src/features/profile/library.ts';

const root = dirname(fileURLToPath(import.meta.url));
export async function createApp({ database = ':memory:', env = process.env, fetchImpl = fetch, storeFactory } = {}) {
  const positiveInt = (value, fallback) => { const n = Number(value); return Number.isSafeInteger(n) && n > 0 ? n : fallback; };
  if ((env.RENDER === 'true' || env.REQUIRE_POSTGRES === 'true') && !env.DATABASE_URL) throw new Error('Configure DATABASE_URL antes de publicar. SQLite local não é aceito nessa hospedagem.');
  const limits = { userLimit: positiveInt(env.AI_USER_DAILY_LIMIT, 20), globalLimit: positiveInt(env.AI_GLOBAL_DAILY_LIMIT, 200) };
  const store = storeFactory ? await storeFactory(limits) : env.DATABASE_URL ? await openPostgresStore(env.DATABASE_URL, limits) : await openStore(database, limits);
  const origins = (env.APP_ORIGINS ?? 'http://localhost:8081,http://localhost:8082,http://localhost:8083').split(',').map((s) => s.trim()).filter(Boolean);
  const ai = makeHandler({ env: (name) => name === 'APP_ORIGINS' ? origins.join(',') : env[name], fetch: fetchImpl, authenticate: store.authenticate, consumeQuota: store.consumeQuota });
  const product = makeProductHandler({ env: (name) => env[name], fetch: fetchImpl, authenticate: store.authenticate, consumeQuota: store.consumeQuota });
  let hashing = 0;
  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', ...(origin && origins.includes(origin) ? { 'Access-Control-Allow-Origin': origin } : {}) };
    const reply = (status, body) => { res.writeHead(status, headers); res.end(status === 204 ? undefined : JSON.stringify(body)); };
    try {
      if (origin && !origins.includes(origin)) return reply(403, { error: 'Origem não autorizada.' });
      if (req.method === 'OPTIONS') return reply(204, {});
      const path = new URL(req.url, 'http://backend.local').pathname;
      if (req.method === 'GET' && path === '/health') {
        try { await store.health?.(); } catch { return reply(503, { status: 'unavailable', error: 'Banco temporariamente indisponível.' }); }
        return reply(200, { status: 'ok', apiVersion: 3, nutritionSource: 'TBCA', tbcaFoodCount: 5828, storage: env.DATABASE_URL ? 'postgres' : 'sqlite', profileStorage: true, aiConfigured: Boolean(env.GEMINI_API_KEY), comparisonAIConfigured: Boolean(env.GEMINI_API_KEY), comparisonAIProvider: 'Google Gemini', productAIConfigured: Boolean(env.GEMINI_API_KEY), productAIProvider: 'Google Gemini' });
      }
      const bearer = /^Bearer ([A-Za-z0-9_-]{1,512})$/.exec(req.headers.authorization ?? '')?.[1];
      const libraryUser = path === '/profile/library' && bearer ? await store.authenticate(bearer) : null;
      if (path === '/profile/library' && !libraryUser) return reply(401, { error: 'Entre na sua conta para acessar seus alimentos.' });
      if (path === '/profile/library' && req.method === 'GET') return reply(200, { library: await store.library(libraryUser.id) });
      if (req.method === 'GET' && path === '/auth/me') {
        const user = bearer ? await store.authenticate(bearer) : null;
        return reply(user ? 200 : 401, user ? { user } : { error: 'Sessão inválida.' });
      }
      if (req.method !== 'POST' || !['/auth/signup', '/auth/login', '/auth/refresh', '/auth/logout', '/ai/compare', '/ai/product', '/profile/library'].includes(path)) return reply(404, { error: 'Rota não encontrada.' });
      if (path.startsWith('/ai/') && (!bearer || !await store.authenticate(bearer))) return reply(401, { error: 'Entre na sua conta para usar a IA.' });
      if (!(req.headers['content-type'] ?? '').toLowerCase().startsWith('application/json')) return reply(415, { error: 'Envie os dados em JSON.' });
      const chunks = []; let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > (path === '/profile/library' ? 32768 : 8192)) { reply(413, { error: 'Consulta muito grande.' }); req.resume(); return; }
        chunks.push(chunk);
      }
      let body;
      const raw = Buffer.concat(chunks);
      try { body = JSON.parse(raw.toString('utf8')); }
      catch { return reply(400, { error: 'Dados inválidos.' }); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, { error: 'Dados inválidos.' });
      if (path === '/profile/library') {
        try { return reply(200, { library: await store.updateLibrary(libraryUser.id, parseOperation(body)) }); }
        catch (error) {
          if (error instanceof LibraryError) return reply(400, { error: error.message });
          throw error;
        }
      }
      if (path === '/auth/signup' || path === '/auth/login') {
        const forwarded = env.TRUST_PROXY === 'true' && typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'].split(',').at(-1).trim() : null;
        const ip = forwarded || req.socket.remoteAddress || 'unknown';
        const action = path.endsWith('signup') ? 'signup' : 'login';
        if (!await store.allowAuth(ip, body.email, action) || hashing >= 4) return reply(429, { error: 'Muitas tentativas. Aguarde antes de tentar novamente.' });
        if (!credentials(body.email, body.password, action === 'signup')) return reply(400, { error: 'Confira o e-mail e a senha. No cadastro, use pelo menos dez caracteres.' });
        hashing += 1;
        try {
          if (action === 'signup') {
            await store.register(body.email, body.password);
            return reply(200, { message: 'Cadastro recebido. Entre com seu e-mail e senha. Se já tiver conta, use sua senha atual.' });
          }
          const session = await store.login(body.email, body.password);
          return reply(session ? 200 : 401, session ?? { error: 'E-mail ou senha incorretos.' });
        } finally { hashing -= 1; }
      }
      if (path === '/auth/refresh') {
        const session = await store.rotate(body.refresh_token);
        return reply(session ? 200 : 401, session ?? { error: 'Sua sessão expirou. Entre novamente.' });
      }
      if (path === '/auth/logout') { if (bearer) await store.logout(bearer); return reply(204, {}); }
      const response = await (path === '/ai/product' ? product : ai)(new Request(`http://backend.local${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bearer}`, ...(origin ? { Origin: origin } : {}) }, body: raw }));
      res.writeHead(response.status, headers); res.end(await response.text());
    } catch { if (!res.headersSent) reply(500, { error: 'O servidor não conseguiu concluir a solicitação.' }); else res.end(); }
  });
  server.requestTimeout = 20000; server.headersTimeout = 10000;
  server.on('close', () => { Promise.resolve(store.close()).catch(() => console.error('Não foi possível encerrar o banco normalmente.')); });
  return { server, store };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3001);
  const database = resolve(process.env.DATABASE_PATH || resolve(root, 'data/rotulo.sqlite'));
  let app;
  try { app = await createApp({ database }); }
  catch { console.error('Não foi possível iniciar o backend. Confira DATABASE_URL, a instalação das dependências e a disponibilidade do banco. Os detalhes privados não são exibidos.'); process.exit(1); }
  const { server } = app;
  const host = process.env.HOST || '127.0.0.1';
  server.on('error', (error) => { console.error(error.code === 'EADDRINUSE' ? `A porta ${port} já está em uso. Confira http://${host}:${port}/health ou encerre o backend anterior com Ctrl+C.` : 'Não foi possível iniciar o backend. Confira o endereço e a porta.'); process.exitCode = 1; });
  server.listen(port, host, () => console.log(`Rótulo API: http://${host}:${port} · Gemini ${process.env.GEMINI_API_KEY ? 'configurado' : 'aguardando chave'}`));
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close());
}
