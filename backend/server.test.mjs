import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from './server.mjs';
import { openStore } from './database.mjs';
import { compareEvidence, brandedEvidence, parseExplanation } from './comparison.ts';

const password = 'fixture-password-123';
const origin = 'http://localhost:8081';
async function app(t, options = {}) {
  const calls = [];
  const { server, store } = await createApp({
    env: { APP_ORIGINS: origin, GEMINI_API_KEY: 'private-fixture-key', AI_USER_DAILY_LIMIT: '2', ...options.env },
    fetchImpl: async (url, opts) => {
      calls.push({ url, opts });
      if (url.includes('openfoodfacts.org')) return new Response('{}', { status: 404 });
      if (options.throwNetwork) throw new Error('network');
      return new Response(JSON.stringify(options.response ?? { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ summary: 'O alimento B oferece mais fibras.', suggestion: 'Considere o alimento B para o critério escolhido.', attention: 'Confira o preparo e os demais nutrientes.' }) }] } }] }), { status: options.modelStatus ?? 200 });
    },
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  async function post(path, data, token, extraHeaders = {}) {
    return fetch(base + path, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extraHeaders }, body: JSON.stringify(data) });
  }
  async function account() {
    await post('/auth/signup', { email: 'ryan@example.com', password });
    const response = await post('/auth/login', { email: 'ryan@example.com', password });
    assert.equal(response.status, 200); return response.json();
  }
  return { server, store, base, post, account, calls };
}
const comparison = { codes: ['tbca:BRC0018A', 'tbca:BRC0016A'], goal: 'fiber' };

test('actual HTTP signup, failed password, login, profile and logout', async (t) => {
  const api = await app(t);
  assert.equal((await api.post('/auth/signup', { email: 'invalid', password: 'x' })).status, 400);
  const session = await api.account();
  assert.equal((await api.post('/auth/login', { email: 'ryan@example.com', password: 'wrong-password' })).status, 401);
  const me = await fetch(api.base + '/auth/me', { headers: { Authorization: `Bearer ${session.access_token}` } });
  assert.equal(me.status, 200); assert.equal((await me.json()).user.email, 'ryan@example.com');
  assert.equal((await api.post('/auth/logout', {}, session.access_token)).status, 204);
  assert.equal((await api.post('/ai/compare', comparison, session.access_token)).status, 401);
});
test('refresh rotates credentials and cannot be replayed', async (t) => {
  const api = await app(t); const session = await api.account();
  const refreshed = await api.post('/auth/refresh', { refresh_token: session.refresh_token });
  assert.equal(refreshed.status, 200); const next = await refreshed.json();
  assert.notEqual(next.access_token, session.access_token);
  assert.equal(api.store.authenticate(session.access_token), null);
  assert.equal((await api.post('/auth/refresh', { refresh_token: session.refresh_token })).status, 401);
  assert.ok(api.store.authenticate(next.access_token));
});
test('SQLite persists accounts but never raw passwords or session tokens', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'rotulo-db-')); const file = join(dir, 'test.sqlite');
  let store = await openStore(file);
  try {
    await store.register('ryan@example.com', password); const session = await store.login('ryan@example.com', password);
    const reader = new DatabaseSync(file);
    const user = reader.prepare('SELECT * FROM users').get();
    const saved = reader.prepare('SELECT * FROM sessions').get(); reader.close();
    assert.ok(user.password_hash.startsWith('scrypt$'));
    assert.equal(JSON.stringify(user).includes(password), false);
    assert.equal(JSON.stringify(saved).includes(session.access_token), false);
    assert.equal(JSON.stringify(saved).includes(session.refresh_token), false);
    store.close(); store = await openStore(file);
    assert.ok(await store.login('ryan@example.com', password));
  } finally { store.close(); rmSync(dir, { recursive: true, force: true }); }
});
test('duplicate signup never changes the existing password', async (t) => {
  const api = await app(t); await api.account();
  const response = await api.post('/auth/signup', { email: 'RYAN@example.com', password: 'another-password' });
  assert.equal(response.status, 200);
  assert.ok(await api.store.login('ryan@example.com', password));
  assert.equal(await api.store.login('ryan@example.com', 'another-password'), null);
});
test('unauthorized origin and forged session cannot reach AI', async (t) => {
  const api = await app(t);
  assert.equal((await api.post('/auth/login', {}, null, { Origin: 'https://other.invalid' })).status, 403);
  assert.equal((await api.post('/ai/compare', comparison, 'forged')).status, 401);
  assert.equal(api.calls.length, 0);
});
test('auth attempts are limited', async (t) => {
  const api = await app(t);
  for (let i = 0; i < 10; i++) assert.equal((await api.post('/auth/login', { email: 'test@example.com', password: 'invalid' })).status, 401);
  assert.equal((await api.post('/auth/login', { email: 'test@example.com', password: 'invalid' })).status, 429);
});
test('request size is bounded', async (t) => {
  const api = await app(t);
  assert.equal((await api.post('/auth/signup', { email: 'r@example.com', password: 'x'.repeat(9000) })).status, 413);
});
test('real HTTP route resolves local TBCA evidence and hides account data from model', async (t) => {
  const api = await app(t); const session = await api.account();
  const response = await api.post('/ai/compare', { ...comparison, foods: [{ kcal: 999999 }], email: 'private@example.com' }, session.access_token);
  assert.equal(response.status, 200); const result = await response.json();
  assert.equal(result.winner, 'tbca:BRC0016A');
  assert.equal(result.foods[0].kcal, 131);
  const sent = JSON.parse(api.calls[0].opts.body);
  const evidence = JSON.parse(sent.contents[0].parts[0].text);
  assert.equal(JSON.stringify(sent).includes('private@example.com'), false);
  assert.equal(JSON.stringify(sent).includes('ryan@example.com'), false);
  assert.equal(JSON.stringify(sent).includes('tbca:'), false);
  assert.equal(JSON.stringify(sent).includes('ARROZ'), false);
  assert.equal(evidence.winner, 'B');
  assert.equal(result.provider, 'Google Gemini');
  assert.equal(api.calls[0].opts.headers['x-goog-api-key'], 'private-fixture-key');
  assert.equal(sent.generationConfig.responseJsonSchema.type, 'object');
  assert.equal(JSON.stringify(result).includes('private-fixture-key'), false);
});
test('daily quota blocks further model calls', async (t) => {
  const api = await app(t); const session = await api.account();
  for (let i = 0; i < 2; i++) assert.equal((await api.post('/ai/compare', comparison, session.access_token)).status, 200);
  assert.equal((await api.post('/ai/compare', comparison, session.access_token)).status, 429);
  assert.equal(api.calls.length, 2);
});
test('global quota rolls back the user quota increment when rejected', async () => {
  const store = await openStore(':memory:', { userLimit: 5, globalLimit: 1 });
  try { assert.equal(store.consumeQuota('first'), true); assert.equal(store.consumeQuota('second'), false); assert.equal(store.consumeQuota('second'), false); }
  finally { store.close(); }
});
test('absent product never gets invented by AI', async (t) => {
  const api = await app(t); const session = await api.account();
  const response = await api.post('/ai/compare', { ...comparison, codes: ['7898672011768', 'tbca:BRC0018A'] }, session.access_token);
  assert.equal(response.status, 404);
  assert.equal(api.calls.some((call) => call.url.includes('generativelanguage.googleapis.com')), false);
});
test('missing API key preserves login and reports AI not configured', async (t) => {
  const api = await app(t, { env: { GEMINI_API_KEY: '' } }); const session = await api.account();
  assert.equal((await api.post('/ai/compare', comparison, session.access_token)).status, 503);
  assert.equal(api.calls.length, 0);
});
test('model refusal or truncation does not become advice', async (t) => {
  const api = await app(t, { response: { status: 'incomplete' } }); const session = await api.account();
  assert.equal((await api.post('/ai/compare', comparison, session.access_token)).status, 502);
});
test('medication, unknown nutrition and incompatible units cannot produce a winner', () => {
  assert.throws(() => brandedEvidence({ product_name: 'Novalgina' }, '12345678'));
  assert.throws(() => brandedEvidence({ product_name: 'Unknown', nutriments: {} }, '12345678'));
  const a = brandedEvidence({ product_name: 'A', categories_tags: ['en:biscuits'], nutriments: { fiber_100g: 5 } }, '12345678');
  const b = { ...a, code: '12345679', fiber: 1 };
  assert.equal(compareEvidence([a, b], 'fiber').winner, a.code);
  assert.equal(compareEvidence([a, { ...b, base: 'ml' }], 'fiber').winner, null);
  assert.equal(compareEvidence([a, { ...b, source: 'TBCA' }], 'fiber').winner, null);
  assert.throws(() => parseExplanation({ summary: '999 calorias', suggestion: 'B', attention: 'Confira.' }));
});

test('Gemini rejects blocked, truncated, malformed and numeric comparison explanations', async (t) => {
  const cases = [
    { candidates: [{ finishReason: 'MAX_TOKENS' }] },
    { promptFeedback: { blockReason: 'SAFETY' } },
    { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'invalid-json' }] } }] },
    { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ summary: 'Tem 25 calorias', suggestion: 'B', attention: 'Confira.' }) }] } }] },
  ];
  for (const response of cases) {
    const api = await app(t, { response }); const session = await api.account();
    assert.equal((await api.post('/ai/compare', comparison, session.access_token)).status, 502);
  }
});
test('Gemini rate limits and outages return errors without exposing credentials', async (t) => {
  for (const options of [{ modelStatus: 429 }, { modelStatus: 503 }, { throwNetwork: true }]) {
    const api = await app(t, options); const session = await api.account();
    const result = await api.post('/ai/compare', comparison, session.access_token);
    assert.equal(result.status, options.modelStatus === 429 ? 429 : 502);
    assert.equal((await result.text()).includes('private-fixture-key'), false);
  }
});
test('health reflects Gemini for both routes and ignores legacy OpenAI credentials', async (t) => {
  const api = await app(t, { env: { GEMINI_API_KEY: '', OPENAI_API_KEY: 'legacy-key' } });
  const body = await (await fetch(api.base + '/health')).json();
  assert.equal(body.aiConfigured, false);
  assert.equal(body.comparisonAIConfigured, false);
  assert.equal(body.productAIConfigured, false);
  assert.equal(body.comparisonAIProvider, 'Google Gemini');
});
test('invalid Gemini model is rejected before any network request', async (t) => {
  const api = await app(t, { env: { GEMINI_MODEL: '../invalid' } }); const session = await api.account();
  assert.equal((await api.post('/ai/compare', comparison, session.access_token)).status, 503);
  assert.equal(api.calls.length, 0);
});

test('TBCA missing sugars and quarantined values cannot produce AI advice',async(t)=>{const api=await app(t);const session=await api.account();assert.equal((await api.post('/ai/compare',{...comparison,goal:'sugars'},session.access_token)).status,422);assert.equal((await api.post('/ai/compare',{codes:['tbca:BRC1122A','tbca:BRC0018A'],goal:'fiber'},session.access_token)).status,422);assert.equal(api.calls.length,0);const health=await(await fetch(api.base+'/health')).json();assert.equal(health.nutritionSource,'TBCA');assert.equal(health.tbcaFoodCount,5828);});
