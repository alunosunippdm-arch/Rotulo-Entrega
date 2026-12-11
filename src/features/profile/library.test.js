import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLibrarySync } from './library-sync';
import { emptyLibrary, applyLibraryAction, parseFood } from './library';
import { getOfficialFood } from '../food/utils/official-foods';
import records from '../food/data/tbca.json';

const food = { code: '12345678', name: 'Teste', brand: '', quantity: '', categories: [], category: null, base: 'g', grade: null, kcal: null, sugars: 0, saturated: null, salt: null, protein: null, fiber: 2, fetchedAt: '2026-11-08T00:00:00.000Z' };
const tick = () => new Promise((resolve) => setImmediate(resolve));
function setup({ request, raw = null } = {}) {
  let cache = raw, state, status;
  const engine = createLibrarySync({ cache: { read: () => cache, write: (v) => { cache = v; } }, request: request ?? (async () => emptyLibrary()), publish: (s, p) => { state = s; status = p; } });
  engine.start();
  return { engine, get state() { return state; }, get status() { return status; }, get cache() { return cache; } };
}

test('all included TBCA records can be stored without changing nutrient values', () => {
  assert.equal(records.length, 5828);
  for (const record of records) {
    const food = getOfficialFood(`tbca:${record.foodCode}`);
    assert.deepEqual(parseFood(food), food);
  }
});
test('offline edits persist and replay after app restart without turning null into zero', async () => {
  const offline = setup({ request: async () => { throw new Error('Sem conexão'); } });
  await tick(); offline.engine.change({ type: 'record', food }); offline.engine.change({ type: 'save', code: food.code });
  await tick(); assert.deepEqual(offline.state.saved, [food.code]); assert.equal(offline.status.pending, 2);
  const raw = offline.cache; offline.engine.stop();
  let remote = emptyLibrary();
  const online = setup({ raw, request: async (op) => { if (op) remote = applyLibraryAction(remote, op.action); return remote; } });
  await tick(); await online.engine.sync();
  assert.deepEqual(remote.saved, [food.code]); assert.equal(online.status.pending, 0);
  assert.equal(online.state.foods[food.code].kcal, null); assert.equal(online.state.foods[food.code].sugars, 0);
  online.engine.stop();
});
test('a delayed response from the previous account cannot publish or write its cache', async () => {
  let finish;
  const first = setup({ request: () => new Promise((resolve) => { finish = resolve; }) });
  first.engine.stop(); const before = first.cache;
  const second = setup(); await tick();
  finish(applyLibraryAction(emptyLibrary(), { type: 'record', food })); await tick();
  assert.deepEqual(first.state.history, []); assert.equal(first.cache, before);
  assert.deepEqual(second.state.history, []); second.engine.stop();
});
test('an edit created while synchronization is waiting is included in the same queue', async () => {
  let resolveRead, remote = emptyLibrary();
  const current = setup({ request: async (op) => {
    if (op) { remote = applyLibraryAction(remote, op.action); return remote; }
    return new Promise((resolve) => { resolveRead = resolve; });
  } });
  current.engine.change({ type: 'record', food }); current.engine.change({ type: 'save', code: food.code });
  resolveRead(remote); await tick();
  assert.deepEqual(remote.saved, [food.code]); assert.equal(current.status.pending, 0); current.engine.stop();
});
test('operation id survives an uncertain response so retry can be deduplicated', async () => {
  let remote = emptyLibrary(), appliedId, offline = true; const calls = [];
  const current = setup({ request: async (op) => {
    if (!op) return remote;
    calls.push(op.id);
    if (op.id !== appliedId) { remote = applyLibraryAction(remote, op.action); appliedId = op.id; }
    if (offline) throw new Error('Resposta perdida');
    return remote;
  } });
  await tick(); current.engine.change({ type: 'record', food }); await tick();
  assert.equal(current.status.pending, 1); offline = false; await current.engine.sync();
  assert.equal(calls.length, 2); assert.equal(calls[0], calls[1]); assert.equal(current.status.pending, 0); current.engine.stop();
});
test('unsynchronized saves include their label when another device evicts the old history', async () => {
  let remote = applyLibraryAction(emptyLibrary(), { type: 'record', food });
  const current = setup({ request: async (op) => { if (op) remote = applyLibraryAction(remote, op.action); return remote; } });
  await tick(); remote = emptyLibrary(); current.engine.change({ type: 'save', code: food.code }); await tick();
  assert.deepEqual(remote.saved, [food.code]); current.engine.stop();
});
test('history and favorites stay bounded and invalid edits do not discard existing data', () => {
  let state = emptyLibrary();
  for (let i = 0; i < 100; i++) {
    const item = { ...food, code: String(12345000 + i) };
    state = applyLibraryAction(state, { type: 'record', food: item }); state = applyLibraryAction(state, { type: 'save', code: item.code });
  }
  assert.equal(state.saved.length, 100); assert.equal(state.history.length, 40);
  assert.throws(() => applyLibraryAction(state, { type: 'save', code: '99999999', food: { ...food, code: '99999999' } }), /limite/);
  assert.equal(state.saved.length, 100);
});

test('a save exceeding a concurrent remote limit is reported without blocking later edits', async () => {
  let remote = emptyLibrary();
  const current = setup({ request: async (op) => {
    if (op?.action.type === 'save') throw Object.assign(new Error('Limite atingido'), { status: 400 });
    if (op) remote = applyLibraryAction(remote, op.action);
    return remote;
  } });
  await tick(); current.engine.change({ type: 'record', food }); await tick();
  for (let i = 0; i < 100; i++) {
    const item = { ...food, code: String(22345000 + i) };
    remote = applyLibraryAction(remote, { type: 'save', code: item.code, food: item });
  }
  current.engine.change({ type: 'save', code: food.code }); await tick();
  assert.equal(current.status.pending, 0); assert.match(current.status.error, /recusada/);
  assert.equal(current.state.saved.length, 100); assert.equal(current.state.saved.includes(food.code), false);
  current.engine.change({ type: 'clearComparison' }); await tick(); assert.equal(current.status.pending, 0);
  current.engine.stop();
});

test('old saved reference identity survives without becoming TBCA',()=>{const previous={...food,code:'ibge:6300101:99',source:'ibge',official:{foodCode:6300101,preparationCode:99,preparation:'anterior',reference:'referência anterior',description:'registro salvo',sodium:1,sodiumAdded:null}};assert.deepEqual(parseFood(previous),previous);});
