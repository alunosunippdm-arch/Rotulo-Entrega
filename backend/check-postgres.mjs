import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from './server.mjs';
import { createPostgresPool, openPostgresStore } from './postgres.mjs';

const email = `rotulo-check-${randomUUID()}@example.invalid`;
const otherEmail = `rotulo-check-${randomUUID()}@example.invalid`;
const password = randomUUID() + randomUUID();
let pool, store, server;
try {
  if (!process.env.DATABASE_URL) throw new Error('missing database');
  pool = await createPostgresPool(process.env.DATABASE_URL);
  store = await openPostgresStore(process.env.DATABASE_URL, { pool });
  await store.health();
  console.log('Conexão TLS com PostgreSQL: OK');
  ({ server } = await createApp({ env: { DATABASE_URL: process.env.DATABASE_URL }, storeFactory: async () => store }));
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (path, body, token) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  const account = async (value) => {
    assert.equal((await post('/auth/signup', { email: value, password })).status, 200);
    const response = await post('/auth/login', { email: value, password }); assert.equal(response.status, 200); return response.json();
  };
  const first = await account(email), second = await account(otherEmail);
  assert.equal((await post('/auth/login', { email, password: 'incorrect-password' })).status, 401);
  const food = { code: '12345678', name: 'Teste temporário de conexão', brand: '', quantity: '', categories: [], category: null, base: 'g', grade: null, kcal: null, sugars: 0, saturated: null, salt: null, protein: null, fiber: 2, fetchedAt: new Date().toISOString() };
  const edit = async (id, action) => {
    const response = await post('/profile/library', { id: `check_operation_${id}`, action }, first.access_token);
    assert.equal(response.status, 200); return (await response.json()).library;
  };
  await edit(1, { type: 'record', food });
  assert.deepEqual((await edit(2, { type: 'save', code: food.code })).saved, [food.code]);
  const isolated = await fetch(base + '/profile/library', { headers: { Authorization: `Bearer ${second.access_token}` } });
  assert.deepEqual((await isolated.json()).library.saved, []);
  await edit(3, { type: 'unsave', code: food.code });
  assert.deepEqual((await edit(2, { type: 'save', code: food.code })).saved, []);
  const repeated = await Promise.all([post('/auth/refresh', { refresh_token: first.refresh_token }), post('/auth/refresh', { refresh_token: first.refresh_token })]);
  assert.deepEqual(repeated.map((r) => r.status).sort(), [200, 401]);
  const next = await repeated.find((r) => r.status === 200).json();
  await post('/auth/logout', {}, next.access_token);
  const afterLogout = await fetch(base + '/profile/library', { headers: { Authorization: `Bearer ${next.access_token}` } });
  assert.equal(afterLogout.status, 401);
  console.log('Cadastro, senha, perfil, isolamento, reenvio, rotação concorrente e saída: OK');
} catch {
  console.error('A verificação não foi concluída. Confira DATABASE_URL, a instalação de pg e a disponibilidade do banco. Nenhuma credencial é exibida.');
  process.exitCode = 1;
} finally {
  if (pool) {
    try { await pool.query('DELETE FROM rotulo_users WHERE email IN ($1,$2)', [email, otherEmail]); }
    catch { console.error('Não foi possível remover as contas temporárias de teste. Elas usam domínio example.invalid e prefixo rotulo-check-.'); process.exitCode = 1; }
  }
  if (server) { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); }
  else if (store) await store.close();
  else if (pool) await pool.end();
}
