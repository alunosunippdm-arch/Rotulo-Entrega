import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from './server.mjs';
import { openStore } from './database.mjs';

const food = { code: '12345678', name: 'Alimento de teste', brand: 'Exemplo', quantity: '', categories: ['en:biscuits'], category: 'en:biscuits', base: 'g', grade: 'b', kcal: 100, sugars: null, saturated: 0, salt: null, protein: 2, fiber: 4, fetchedAt: '2026-11-08T00:00:00.000Z' };
const operation = (n, action) => ({ id: `operation_fixture_${n}`, action });
async function start(t) {
  const { server } = await createApp({ env: {} });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (path, token, body) => fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  async function account(email) {
    const value = { email, password: 'test-password-123' };
    assert.equal((await call('/auth/signup', null, value)).status, 200);
    return (await (await call('/auth/login', null, value)).json()).access_token;
  }
  const edit = async (token, n, action) => {
    const res = await call('/profile/library', token, operation(n, action));
    assert.equal(res.status, 200); return (await res.json()).library;
  };
  return { call, account, edit };
}

test('profile requires a real session and accounts cannot read or modify each other', async (t) => {
  const api = await start(t);
  assert.equal((await api.call('/profile/library')).status, 401);
  assert.equal((await api.call('/profile/library', 'forged', operation(1, { type: 'record', food }))).status, 401);
  const a = await api.account('a@example.com'), b = await api.account('b@example.com');
  await api.edit(a, 1, { type: 'record', food });
  await api.edit(a, 2, { type: 'save', code: food.code });
  const response = await api.call('/profile/library', b);
  assert.deepEqual((await response.json()).library.saved, []);
  await api.call('/profile/library', b, { ...operation(3, { type: 'record', food: { ...food, name: 'B' } }), user_id: 'a@example.com' });
  const result = (await (await api.call('/profile/library', a)).json()).library;
  assert.deepEqual(result.saved, [food.code]); assert.equal(result.foods[food.code].name, food.name);
});

test('favorites, history and current comparison restore in another session; retry does not repeat edits', async (t) => {
  const api = await start(t), token = await api.account('a@example.com');
  await api.edit(token, 1, { type: 'record', food });
  await api.edit(token, 2, { type: 'save', code: food.code });
  await api.edit(token, 3, { type: 'compare', code: food.code });
  await api.edit(token, 4, { type: 'unsave', code: food.code });
  let state = await api.edit(token, 2, { type: 'save', code: food.code });
  assert.deepEqual(state.saved, []);
  const otherToken = await api.account('a@example.com');
  state = (await (await api.call('/profile/library', otherToken)).json()).library;
  assert.deepEqual(state.history, [food.code]); assert.deepEqual(state.comparison, [food.code]);
  assert.equal(state.foods[food.code].sugars, null); assert.equal(state.foods[food.code].saturated, 0);
  await api.call('/auth/logout', token, {});
  assert.equal((await api.call('/profile/library', token)).status, 401);
});

test('profile rejects malformed foods, invalid operations and large bodies', async (t) => {
  const api = await start(t), token = await api.account('a@example.com');
  for (const action of [{ type: 'record', food: { ...food, kcal: -1 } }, { type: 'record', food: { ...food, source: 'ibge' } }, { type: 'unknown' }, { type: 'save', code: '__proto__' }]) {
    assert.equal((await api.call('/profile/library', token, operation(1, action))).status, 400);
  }
  assert.equal((await api.call('/profile/library', token, { padding: 'x'.repeat(40000) })).status, 413);
  assert.deepEqual((await (await api.call('/profile/library', token)).json()).library.history, []);
});

test('separate device edits preserve existing favorites and carry labels evicted from history', async (t) => {
  const api = await start(t), token = await api.account('a@example.com');
  await api.edit(token, 1, { type: 'save', code: food.code, food });
  const second = { ...food, code: '12345679' };
  const state = await api.edit(token, 2, { type: 'save', code: second.code, food: second });
  assert.deepEqual(state.saved, [second.code, food.code]);
  const changed = await api.edit(token, 3, { type: 'unsave', code: food.code });
  assert.deepEqual(changed.saved, [second.code]); assert.equal(changed.foods[food.code], undefined);
});

test('profile and retry receipts survive closing and reopening SQLite', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'rotulo-profile-')), file = join(dir, 'accounts.sqlite');
  let store = await openStore(file);
  try {
    await store.register('a@example.com', 'test-password-123');
    const session = await store.login('a@example.com', 'test-password-123');
    const id = session.user.id;
    store.updateLibrary(id, operation(1, { type: 'save', code: food.code, food }));
    store.close(); store = await openStore(file);
    assert.deepEqual(store.library(id).saved, [food.code]);
    store.updateLibrary(id, operation(2, { type: 'unsave', code: food.code }));
    store.updateLibrary(id, operation(1, { type: 'save', code: food.code, food }));
    assert.deepEqual(store.library(id).saved, []);
  } finally { store.close(); rmSync(dir, { recursive: true, force: true }); }
});
