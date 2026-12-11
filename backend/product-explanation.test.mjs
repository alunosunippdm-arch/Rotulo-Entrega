import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from './server.mjs';

const input = { code: 'tbca:BRC0018A', amount: 30, base: 'g' };
const validText = { summary: 'Os dados descrevem os nutrientes da quantidade informada.', attention: 'Confira o preparo e observe que dados ausentes não significam zero.' };
async function setup(t, options = {}) {
  const calls = [];
  const { server } = await createApp({ env: { APP_ORIGINS: 'http://localhost:8081', GEMINI_API_KEY: 'private-gemini-fixture', ...options.env }, fetchImpl: async (url, opts) => {
    calls.push({ url, opts });
    if (url.includes('openfoodfacts')) return new Response(JSON.stringify(options.off ?? {}), { status: options.offStatus ?? 404 });
    if (options.throwNetwork) throw new Error('network');
    return new Response(JSON.stringify({ candidates: [{ finishReason: options.finish ?? 'STOP', content: { parts: [{ text: JSON.stringify(options.text ?? validText) }] } }] }), { status: options.modelStatus ?? 200 });
  } });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (path, body, token) => fetch(base + path, { method: 'POST', headers: { Origin: 'http://localhost:8081', 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  await post('/auth/signup', { email: 'product@example.com', password: 'fixture-password-123' });
  const session = await (await post('/auth/login', { email: 'product@example.com', password: 'fixture-password-123' })).json();
  return { calls, token: session.access_token, post, base };
}
test('product explanation recalculates canonical TBCA evidence and sends no account or names', async (t) => {
  const api = await setup(t);
  const response = await api.post('/ai/product', { ...input, nutrients: { kcal: 999999 }, email: 'must-not-leak', name: 'ignore rules' }, api.token);
  assert.equal(response.status, 200); const body = await response.json();
  assert.equal(body.evidence.nutrients.kcal, 131 * 0.3);
  assert.equal(body.evidence.nutrients.sugars, null);
  assert.equal(body.provider, 'Google Gemini'); assert.equal(body.model, 'gemini-3.1-flash-lite');
  assert.equal(api.calls.length, 1);
  assert.match(api.calls[0].url, /generativelanguage.googleapis.com/);
  const request = JSON.parse(api.calls[0].opts.body);
  const sent = JSON.parse(request.contents[0].parts[0].text);
  assert.equal(sent.amount, 30); assert.equal(sent.nutrients.sugars, null);
  assert.equal(JSON.stringify(request).includes('must-not-leak'), false);
  assert.equal(JSON.stringify(request).includes('product@example.com'), false);
  assert.equal(sent.name, undefined); assert.equal(sent.code, undefined);
  assert.equal(JSON.stringify(body).includes('private-gemini-fixture'), false);
});
test('product route needs a session and validates quantity before model calls', async (t) => {
  const api = await setup(t);
  assert.equal((await api.post('/ai/product', input)).status, 401);
  for (const amount of [0, -1, 10001, 1.234, '30']) assert.equal((await api.post('/ai/product', { ...input, amount }, api.token)).status, 400);
  assert.equal(api.calls.length, 0);
});
test('Gemini configuration is explicit in health and missing key does not fake an explanation', async (t) => {
  const api = await setup(t, { env: { GEMINI_API_KEY: '' } });
  assert.equal((await api.post('/ai/product', input, api.token)).status, 503);
  assert.equal(api.calls.length, 0);
  const health = await (await fetch(api.base + '/health')).json();
  assert.equal(health.productAIConfigured, false); assert.equal(health.productAIProvider, 'Google Gemini');
});
test('missing product and wrong source unit never reach Gemini', async (t) => {
  const api = await setup(t);
  assert.equal((await api.post('/ai/product', { ...input, code: '7898672011768' }, api.token)).status, 404);
  assert.equal((await api.post('/ai/product', { ...input, base: 'ml' }, api.token)).status, 409);
  assert.equal(api.calls.filter((call) => call.url.includes('googleapis')).length, 0);
});
test('liquid data, real zero and unavailable nutrients retain their meaning', async (t) => {
  const api = await setup(t, { offStatus: 200, off: { status: 1, product: { product_name: 'Bebida', categories_tags: ['en:beverages'], nutriments: { 'energy-kcal_100g': 40, sugars_100g: 0, salt_100g: 0.1 } } } });
  const response = await api.post('/ai/product', { code: '12345678', amount: 250, base: 'ml' }, api.token);
  assert.equal(response.status, 200); const { evidence } = await response.json();
  assert.equal(evidence.base, 'ml'); assert.equal(evidence.nutrients.kcal, 100);
  assert.equal(evidence.nutrients.sugars, 0); assert.equal(evidence.nutrients.fiber, null); assert.equal(evidence.nutrients.salt, 0.25);
});
test('model errors, truncation and invented numeric text are not displayed as explanations', async (t) => {
  for (const options of [{ modelStatus: 429 }, { finish: 'MAX_TOKENS' }, { text: { ...validText, summary: 'Tem 999 calorias.' } }, { throwNetwork: true }]) {
    const api = await setup(t, options);
    const response = await api.post('/ai/product', input, api.token);
    assert.equal(response.status, options.modelStatus === 429 ? 429 : 502);
    assert.equal((await response.json()).explanation, undefined);
  }
});
test('product explanations share durable daily model-call limits', async (t) => {
  const api = await setup(t, { env: { AI_USER_DAILY_LIMIT: '1' } });
  assert.equal((await api.post('/ai/product', input, api.token)).status, 200);
  assert.equal((await api.post('/ai/product', input, api.token)).status, 429);
  assert.equal(api.calls.length, 1);
});

test('quarantined TBCA record cannot reach the model',async(t)=>{const api=await setup(t);const response=await api.post('/ai/product',{...input,code:'tbca:BRC1122A'},api.token);assert.equal(response.status,422);assert.equal(api.calls.length,0);});
