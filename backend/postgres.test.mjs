import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from './server.mjs';
import { openStore } from './database.mjs';
import { postgresOptions, openPostgresStore, transaction } from './postgres.mjs';
import { digest } from './passwords.mjs';
import { makeHandler } from './ai.ts';
import { makeProductHandler } from './product-explanation.ts';

test('Postgres options require a complete database URL and verify TLS certificates', () => {
  assert.throws(() => postgresOptions('https://example.com'));
  assert.throws(() => postgresOptions('postgresql://example.com/test'));
  const options = postgresOptions('postgresql://fixture:private-fixture@host.neon.tech/database?sslmode=require&channel_binding=require');
  assert.equal(new URL(options.connectionString).searchParams.get('sslmode'), 'verify-full');
  assert.equal(options.enableChannelBinding, true); assert.equal(options.max, 4);
});
test('transactions use one checked-out client and release after commit or rollback', async () => {
  const calls = [];
  const client = { query: async (sql) => { calls.push(sql); }, release: (broken) => { calls.push(`release:${broken}`); } };
  const pool = { connect: async () => client };
  assert.equal(await transaction(pool, async (c) => { assert.equal(c, client); await c.query('work'); return 7; }), 7);
  assert.deepEqual(calls, ['BEGIN', 'work', 'COMMIT', 'release:false']);
  calls.length = 0;
  await assert.rejects(transaction(pool, async () => { throw new Error('query failed'); }), /query failed/);
  assert.deepEqual(calls, ['BEGIN', 'ROLLBACK', 'release:false']);
});
test('a connection whose rollback fails is discarded', async () => {
  let discarded;
  const pool = { connect: async () => ({ query: async (sql) => { if (sql === 'ROLLBACK') throw new Error('connection failed'); }, release: (broken) => { discarded = broken; } }) };
  await assert.rejects(transaction(pool, async () => { throw new Error('failure'); })); assert.equal(discarded, true);
});
test('Postgres authentication binds a hash, not the raw token, and validates session expiry in SQL', async () => {
  const queries = [];
  const pool = { query: async (sql, args) => {
    queries.push({ sql, args });
    return { rows: sql.includes('JOIN rotulo_users') ? [{ id: 'user', email: 'fixture@example.com' }] : [] };
  }, connect: async () => ({ query: (sql, args) => pool.query(sql, args), release: () => {} }), end: async () => {} };
  const store = await openPostgresStore('unused', { pool });
  const user = await store.authenticate('fixture-access-token'); assert.equal(user.id, 'user');
  const query = queries.find((q) => q.sql.includes('JOIN rotulo_users'));
  assert.equal(query.args[0], digest('fixture-access-token'));
  assert.match(query.sql, /access_expire>\$2/); assert.match(query.sql, /refresh_expire>\$2/);
  assert.equal(JSON.stringify(query).includes('fixture-access-token'), false);
  assert.equal(await store.authenticate(''), null);
});
test('hosting without DATABASE_URL refuses to fall back to ephemeral SQLite', async () => {
  await assert.rejects(createApp({ env: { RENDER: 'true' } }), /DATABASE_URL/);
  await assert.rejects(createApp({ env: { REQUIRE_POSTGRES: 'true' } }), /DATABASE_URL/);
});
test('AI routes await asynchronous authentication and quota before any model request', async () => {
  const deps = {
    env: (name) => ['OPENAI_API_KEY', 'GEMINI_API_KEY'].includes(name) ? 'fixture-key' : undefined,
    fetch: async () => assert.fail('A quota refusal must not call a model'),
    authenticate: async () => ({ id: 'fixture-user' }), consumeQuota: async () => false,
  };
  const request = (path, body) => new Request(`http://backend.local${path}`, { method: 'POST', headers: { Authorization: 'Bearer fixture-access', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  assert.equal((await makeHandler(deps)(request('/ai/compare', { codes: ['tbca:BRC0018A', 'tbca:BRC0016A'], goal: 'fiber' }))).status, 429);
  assert.equal((await makeProductHandler(deps)(request('/ai/product', { code: 'tbca:BRC0018A', amount: 100, base: 'g' }))).status, 429);
});
test('HTTP routes await async storage; a database outage never authorizes or discards a profile edit', async (t) => {
  let failRead = false, failWrite = false;
  const { server } = await createApp({ env: {}, storeFactory: async () => {
    const sqlite = await openStore(':memory:');
    const asynchronous = Object.fromEntries(Object.entries(sqlite).map(([key, value]) => [key, async (...args) => value(...args)]));
    return { ...asynchronous,
      authenticate: async (...args) => { await Promise.resolve(); if (failRead) throw new Error('private connection details'); return sqlite.authenticate(...args); },
      updateLibrary: async (...args) => { if (failWrite) throw new Error('private connection details'); return sqlite.updateLibrary(...args); },
    };
  } });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (path, data, token) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(data) });
  const credentials = { email: 'fixture@example.com', password: 'fixture-password-123' };
  assert.equal((await post('/auth/signup', credentials)).status, 200);
  const login = await post('/auth/login', credentials); assert.equal(login.status, 200);
  const session = await login.json();
  const get = () => fetch(base + '/profile/library', { headers: { Authorization: `Bearer ${session.access_token}` } });
  assert.deepEqual((await (await get()).json()).library.saved, []);
  assert.equal((await post('/profile/library', { id: 'operation_fixture_1', action: { type: 'clearComparison' } }, session.access_token)).status, 200);
  failRead = true; const denied = await get(); assert.equal(denied.status, 500); assert.equal((await denied.text()).includes('private'), false); failRead = false;
  failWrite = true;
  const outage = await post('/profile/library', { id: 'operation_fixture_2', action: { type: 'clearComparison' } }, session.access_token);
  assert.equal(outage.status, 500); assert.equal((await outage.text()).includes('private'), false); failWrite = false;
  const refresh = await post('/auth/refresh', { refresh_token: session.refresh_token }); assert.equal(refresh.status, 200);
  const next = await refresh.json();
  assert.equal((await post('/auth/logout', {}, next.access_token)).status, 204);
  assert.equal((await fetch(base + '/profile/library', { headers: { Authorization: `Bearer ${next.access_token}` } })).status, 401);
});
