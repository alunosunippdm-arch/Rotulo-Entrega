import { createOFFTransport, OFFRequestError } from './off-transport';
import { createVoiceController } from './voice-controller';
import { fetchDisplayPhoto, usablePhotoSize } from './display-photo';
import { alternativeEvidence, selectAlternatives, alternativeExplanation, alternativeBlockReason, alternativeCaution, alternativeSpeech, alternativeCategory } from './alternative-rules';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFood, formatNutrient, lookupFood, findAlternatives, FoodNotFoundError } from './food-api';
import { productPhotoURL, fetchProductPhoto } from './product-photo';

describe('food label integrity', () => {
  test('missing nutrients remain absent, never zero', () => {
    const p = parseFood({ code: '12345678', product_name: 'Test label', nutriments: {} });
    assert.equal(p.kcal, null);
    assert.equal(p.grade, null);
    assert.equal(p.salt, null);
    assert.equal(formatNutrient(null), 'Não informado');
  });
  test('keeps genuine zero and converts kJ', () => {
    const p = parseFood({ code: '12345678', product_name: 'Test label', nutriments: { energy_100g: 418.4, sugars_100g: 0 } });
    assert.ok(Math.abs(p.kcal - 100) < 0.001);
    assert.equal(p.sugars, 0);
  });
  test('detects liquid base and valid category', () => {
    const p = parseFood({ code: '12345678', product_name: 'Test label', categories_tags: ['en:beverages', 'en:juices', 'en:CAPITAL-invalid'], nutriments: {} });
    assert.equal(p.base, 'ml');
    assert.equal(p.category, 'en:juices');
  });
  test('rejects incomplete labels and invalid nutrients', () => {
    assert.equal(parseFood({ code: '12345678' }), null);
    const p = parseFood({ code: '12345678', product_name: 'Test label', nutrition_grades: 'unknown', nutriments: { salt_100g: -1, 'energy-kcal_100g': '250' } });
    assert.equal(p.grade, null);
    assert.equal(p.salt, null);
    assert.equal(p.kcal, null);
  });
});

describe('barcode lookup failures', () => {
  async function lookupWithResponse(t, status, body) {
    t.mock.method(globalThis, 'fetch', async (url) => {
      if (String(url).startsWith('https://search.openfoodfacts.org/')) {
        return new Response(JSON.stringify({ hits: [] }), { status: 200 });
      }
      return new Response(JSON.stringify(body), { status });
    });
    return lookupFood('7898672011768');
  }

  test('an absent barcode is not reported as an outage', async (t) => {
    await assert.rejects(lookupWithResponse(t, 404, { status: 0 }), (error) => error instanceof FoodNotFoundError && /código de barras não foi encontrado/.test(error.message));
  });
  test('legacy missing-product response has the same meaning', async (t) => {
    await assert.rejects(lookupWithResponse(t, 200, { status: 0 }), /código de barras não foi encontrado/);
  });
  test('rate limit asks the user to wait', async (t) => {
    await assert.rejects(lookupWithResponse(t, 429, {}), /limite de consultas/);
  });
  test('access refusal retains its HTTP status', async (t) => {
    await assert.rejects(lookupWithResponse(t, 403, {}), /recusou o acesso.*403/);
  });
  test('service failure retains its HTTP status', async (t) => {
    await assert.rejects(lookupWithResponse(t, 503, {}), /falhou.*503/);
  });
  test('incomplete product is distinguished from absent product', async (t) => {
    await assert.rejects(lookupWithResponse(t, 200, { status: 1, product: { code: '7898672011768' } }), /identificação suficiente/);
  });
  test('network failure remains a connection error', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Failed to fetch'); });
    await assert.rejects(lookupFood('7898672011768'), /Confira sua conexão/);
  });
  test('successful product lookup preserves real data', async (t) => {
    const food = await lookupWithResponse(t, 200, {
      status: 1,
      product: { code: '7898672011768', product_name: 'Fixture de teste', nutriments: { sugars_100g: 0 } },
    });
    assert.equal(food.name, 'Fixture de teste');
    assert.equal(food.sugars, 0);
    assert.equal(food.kcal, null);
  });
});


describe('product photo isolation', () => {
  test('only accepts HTTPS product images on the official image host', () => {
    const good = 'https://images.openfoodfacts.org/images/products/123/front_pt.1.200.jpg';
    assert.equal(productPhotoURL(good), good);
    for (const url of ['http://images.openfoodfacts.org/images/products/a.jpg', 'https://example.org/a.jpg', 'https://images.openfoodfacts.org.evil.test/images/products/a.jpg', 'https://user:password@images.openfoodfacts.org/images/products/a.jpg', 'file:///private/photo.jpg', 'https://images.openfoodfacts.org/other/a.jpg', null]) assert.equal(productPhotoURL(url), null);
  });
  test('TBCA entries never cause a product-photo network request', async (t) => {
    const spy = t.mock.method(globalThis, 'fetch', async () => { throw new Error('unexpected network'); });
    assert.equal(await fetchProductPhoto('tbca:BRC0018A'), null);
    assert.equal(spy.mock.callCount(), 0);
  });
  test('only displays a photo from the requested barcode and sends no account tokens', async (t) => {
    const good = 'https://images.openfoodfacts.org/images/products/123/front_pt.1.200.jpg';
    let reply = { product: { code: '12345678', image_front_small_url: good } };
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.match(String(url), /\/product\/(12345678|33333333)\?fields=/);
      assert.equal(options.headers.Authorization, undefined);
      return new Response(JSON.stringify(reply));
    });
    assert.equal(await fetchProductPhoto('12345678'), good);
    reply.product.code = '87654321';
    assert.equal(await fetchProductPhoto('33333333'), null);
  });
  test('a photo outage or invalid response returns a fallback without an error', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 503 }));
    assert.equal(await fetchProductPhoto('12345678'), null);
  });
});

describe('nutrient alternatives with synthetic fixtures', () => {
  const label = (code, values = {}) => ({ ...parseFood({ code, product_name: 'Fixture', categories_tags: ['en:yogurts'], nutriments: { sugars_100g: 10, 'saturated-fat_100g': 2, salt_100g: 0.2, proteins_100g: 4, fiber_100g: 0 } }), ...values });
  test('suggests and explains a nutrient improvement without Nutri-Score', () => {
    const source = label('11111111'), other = label('22222222', { sugars: 8 });
    assert.deepEqual(selectAlternatives(source, [other]), [other]);
    assert.match(alternativeExplanation(source, other), /Menos açúcares: 8 g, em vez de 10 g, por 100 g/);
  });
  test('rejects tradeoffs or invalid nutrients, different unit, category and source', () => {
    const source = label('11111111');
    for (const values of [{ salt: 0.3 }, { protein: 3 }, { salt: 101 }, { base: 'ml' }, { source: 'tbca' }, { categories: ['en:biscuits'] }]) {
      assert.deepEqual(selectAlternatives(source, [label('22222222', { sugars: 8, ...values })]), []);
    }
    assert.ok(alternativeBlockReason({ ...source, category: 'en:dairy', categories: ['en:dairy'] }));
  });
  test('ignores rounding and grade-only changes, keeps genuine zero and deduplicates', () => {
    const source = label('11111111'), better = label('22222222', { sugars: 0 });
    assert.deepEqual(selectAlternatives(source, [source, label('33333333', { sugars: 9.99 }), label('44444444', { grade: 'a', kcal: 0 }), better, better]), [better]);
    assert.equal(alternativeEvidence(source, better)[0].after, 0);
    assert.equal(selectAlternatives(source, Array.from({ length: 12 }, (_, i) => label(String(22222222 + i), { sugars: 8 }))).length, 3);
  });
  test('network uses the same rules and distinguishes outage from no result', async (t) => {
    const source = label('11111111');
    const product = { code: '22222222', product_name: 'Fixture', categories_tags: ['en:yogurts'], nutriments: { sugars_100g: 8, 'saturated-fat_100g': 2, salt_100g: 0.2, proteins_100g: 4, fiber_100g: 0 } };
    const fetch = t.mock.method(globalThis, 'fetch', async (url) => new Response(JSON.stringify(String(url).includes('search.openfoodfacts.org') ? { hits: [product] } : { status: 1, product }), { status: 200 }));
    assert.equal((await findAlternatives(source))[0].code, '22222222');
    fetch.mock.mockImplementation(async () => new Response('{}', { status: 503 }));
    await assert.rejects(findAlternatives({ ...source, category: 'en:biscuits', categories: ['en:biscuits'] }), /503/);
    const count = fetch.mock.callCount();
    assert.deepEqual(await findAlternatives({ ...source, sugars: null }), []);
    assert.equal(fetch.mock.callCount(), count);
  });
  test('verifies the records that look better instead of the first three search hits', async (t) => {
    const source = label('11111111');
    const raw = (code, sugars) => ({ code, product_name: 'Fixture', categories_tags: ['en:yogurts'], nutriments: { sugars_100g: sugars, 'saturated-fat_100g': 2, salt_100g: 0.2, proteins_100g: 4, fiber_100g: 0 } });
    const hits = [raw('22222221', 12), raw('22222222', 11), raw('22222223', 13), raw('22222224', 8), raw('22222225', 7)];
    const lookups = [];
    t.mock.method(globalThis, 'fetch', async (url) => {
      if (String(url).includes('search.openfoodfacts.org')) return new Response(JSON.stringify({ hits }));
      const hit = hits.find((item) => String(url).includes(item.code));
      lookups.push(hit.code);
      return new Response(JSON.stringify({ status: 1, product: hit }));
    });
    const found = await findAlternatives(source);
    assert.deepEqual(found.map((item) => item.code), ['22222225', '22222224']);
    assert.ok(lookups.length <= 3 && lookups.every((code) => ['22222224', '22222225'].includes(code)));
  });
});

describe('refined reading integrity', () => {
  test('reads explicit kJ without mistaking missing or zero energy', () => {
    const f = (n) => parseFood({ code: '12345678', product_name: 'Fixture', nutriments: n });
    assert.ok(Math.abs(f({ 'energy-kj_100g': 418.4 }).kcal - 100) < 1e-8);
    assert.equal(f({ 'energy-kcal_100g': 0, 'energy-kj_100g': 418.4 }).kcal, 0);
    assert.equal(f({ 'energy-kj_100g': '418.4' }).kcal, null);
    assert.equal(formatNutrient(0.01), '0,01'); assert.equal(formatNutrient(0.001), '0,001');
    assert.equal(formatNutrient(0), '0'); assert.equal(formatNutrient(0.0001), 'menos de 0,001');
  });
  test('barcode details bypass an incomplete search index', async (t) => {
    const fetch = t.mock.method(globalThis, 'fetch', async (url) => {
      assert.ok(String(url).includes('/api/v2/product/12345678?'));
      return new Response(JSON.stringify({ status: 1, product: { code: '12345678', product_name: 'Fixture', nutriments: { 'energy-kcal_100g': 5, sugars_100g: 0 } } }));
    });
    const food = await lookupFood('12345678'); assert.equal(food.kcal, 5); assert.equal(fetch.mock.callCount(), 1);
  });
  test('partial comparisons disclose missing values in written and spoken text', () => {
    const source = { code: '11111111', name: 'A', brand: '', base: 'ml', category: 'en:sodas', categories: ['en:sodas'], sugars: 10, saturated: null, salt: 0.01, protein: 0, fiber: null };
    const candidate = { ...source, code: '22222222', name: 'B', sugars: 0 };
    assert.equal(selectAlternatives(source, [candidate]).length, 1);
    assert.match(alternativeCaution(source, candidate), /Comparação parcial.*gorduras saturadas.*fibras/);
    const voice = alternativeSpeech(source, candidate);
    assert.match(voice, /B/); assert.match(voice, /0 gramas, em vez de 10 gramas, por 100 mililitros/);
    assert.match(voice, /Comparação parcial/); assert.match(voice, /não define a opção mais saudável/);
    assert.equal(selectAlternatives(source, [{ ...candidate, sugars: null }]).length, 0);
    assert.equal(selectAlternatives(source, [{ ...candidate, salt: 0.02 }]).length, 0);
    assert.equal(selectAlternatives({ ...source, sugars: 0 }, [{ ...candidate, sugars: 0 }]).length, 0);
  });
  test('fiber criterion works independently and still rejects known tradeoffs', () => {
    const source = { code: '11111111', name: 'A', base: 'g', category: 'en:breads', categories: ['en:breads'], sugars: null, saturated: 1, salt: 0.5, protein: 3, fiber: 2 };
    const candidate = { ...source, code: '22222222', fiber: 4 };
    assert.equal(selectAlternatives(source, [candidate], 'fiber').length, 1);
    assert.equal(selectAlternatives(source, [candidate], 'sugars').length, 0);
    assert.equal(selectAlternatives(source, [{ ...candidate, protein: 2 }], 'fiber').length, 0);
    assert.equal(alternativeSpeech(source, { ...candidate, base: 'ml' }, 'fiber'), 'Não há uma alternativa confirmada neste critério.');
  });
  test('display photos prefer larger official images and never send account credentials', async (t) => {
    const url = 'https://images.openfoodfacts.org/images/products/123/front_pt.1.400.jpg';
    let data = { product: { code: '12345678', image_front_url: url, image_front_small_url: 'https://evil.test/a.jpg' } };
    const fetch = t.mock.method(globalThis, 'fetch', async (_, options) => { assert.equal(options.headers.Authorization, undefined); return new Response(JSON.stringify(data)); });
    assert.equal(await fetchDisplayPhoto('12345678'), url);
    data.product.code = '87654321'; assert.equal(await fetchDisplayPhoto('33333333'), null);
    const calls = fetch.mock.callCount(); assert.equal(await fetchDisplayPhoto('tbca:BRC0018A'), null); assert.equal(fetch.mock.callCount(), calls);
    assert.equal(usablePhotoSize(60, 100), false); assert.equal(usablePhotoSize(400, 400), true); assert.equal(usablePhotoSize(NaN, 400), false);
  });
  test('display photo network failure becomes illustration instead of blocking data', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
    assert.equal(await fetchDisplayPhoto('12345678'), null);
  });
});

describe('shared speech control', () => {
  function setup() {
    const calls = [];
    const controller = createVoiceController({ stop: async () => {}, speak: (text, options) => { calls.push({ text, options }); options.onStart(); }, pause: async () => {}, resume: async () => {} });
    return { controller, calls };
  }
  test('new narration replaces old and stale callbacks cannot stop the new one', async () => {
    const { controller: c, calls } = setup();
    await c.read('first'); await c.read('second');
    calls[0].options.onDone(); assert.equal(c.getSnapshot().status, 'speaking'); assert.equal(c.getSnapshot().text, 'second');
    calls[1].options.onDone(); assert.equal(c.getSnapshot().status, 'idle');
  });
  test('pause, resume and stop maintain state and clear queued reads', async () => {
    const { controller: c } = setup(); await c.read('value');
    await c.pauseOrResume(); assert.equal(c.getSnapshot().status, 'paused');
    await c.pauseOrResume(); assert.equal(c.getSnapshot().status, 'speaking');
    await c.stop(); assert.equal(c.getSnapshot().text, ''); assert.equal(c.getSnapshot().status, 'idle');
  });
  test('cancellation before the engine is ready prevents speech', async () => {
    let release; let spoken = 0;
    const c = createVoiceController({ stop: () => new Promise((resolve) => { release = resolve; }), speak: () => { spoken += 1; } });
    const pending = c.read('old'); const firstRelease = release; void c.stop(); firstRelease(); await pending;
    assert.equal(spoken, 0); assert.equal(c.getSnapshot().status, 'idle'); release();
  });
  test('engine failure remains readable and unsupported pause is harmless', async () => {
    const c = createVoiceController({ stop: async () => {}, speak: (_, options) => { options.onStart(); } });
    await c.read('value'); await c.pauseOrResume(); assert.equal(c.getSnapshot().status, 'speaking');
    const broken = createVoiceController({ stop: async () => { throw new Error('audio'); }, speak: () => assert.fail('must not speak') });
    await broken.read('value'); assert.match(broken.getSnapshot().error, /Confira o som/); assert.equal(broken.getSnapshot().status, 'idle');
  });
});

 test('shared family compares variants without mixing unknown broad categories', () => {
 const a = { code: '11111111', name: 'A', base: 'ml', category: 'en:sugared-colas', categories: ['en:beverages', 'en:colas', 'en:sugared-colas'], sugars: 10, saturated: null, salt: null, protein: null, fiber: null };
 const b = { ...a, code: '22222222', category: 'en:diet-colas', categories: ['en:beverages', 'en:colas', 'en:diet-colas'], sugars: 0 };
 assert.equal(alternativeCategory(a), 'en:colas'); assert.equal(selectAlternatives(a, [b]).length, 1);
 assert.equal(selectAlternatives(a, [{ ...b, categories: ['en:beverages', 'en:fruit-juices'] }]).length, 0);
 });

 test('recommendations verify the exact record instead of trusting stale search data', async (t) => {
 const raw = { code: '22222222', product_name: 'Fixture', categories_tags: ['en:colas'], nutriments: { sugars_100g: 0 } };
 const source = parseFood({ ...raw, code: '11111111', nutriments: { sugars_100g: 10 } });
 t.mock.method(globalThis, 'fetch', async (url) => new Response(JSON.stringify(String(url).includes('search.openfoodfacts.org') ? { hits: [raw] } : { status: 1, product: { ...raw, nutriments: { sugars_100g: 12 } } })));
 assert.deepEqual(await findAlternatives(source), []);
 });

describe('audio ownership and startup regressions', () => {
  test('an unrelated or unfocused control cannot stop or pause another control', async () => {
    let stops = 0, callback;
    const c = createVoiceController({ stop: async () => { stops += 1; }, speak: (_, options) => { callback = options; options.onStart(); }, pause: async () => assert.fail('unrelated pause') });
    await c.read('suggestion', 'owner-a');
    const before = stops;
    await c.stop('owner-b'); await c.pauseOrResume('owner-b');
    assert.equal(stops, before); assert.equal(c.getSnapshot().status, 'speaking');
    await c.read('table', 'owner-b');
    await c.stop('owner-a'); assert.equal(c.getSnapshot().owner, 'owner-b'); assert.equal(c.getSnapshot().status, 'speaking');
    callback.onDone(); await c.stop('owner-b'); assert.equal(c.getSnapshot().status, 'idle');
  });
  test('cancelling while preparing the audio session cannot start speech later', async () => {
    let release, spoken = 0;
    const c = createVoiceController({ stop: async () => {}, prepare: () => new Promise((resolve) => { release = resolve; }), speak: () => { spoken += 1; } });
    const pending = c.read('old', 'a'); await Promise.resolve(); await Promise.resolve();
    await c.stop('a'); release(); await pending;
    assert.equal(spoken, 0); assert.equal(c.getSnapshot().status, 'idle');
  });
  test('missing native start callback exits loading and shows a readable error', async () => {
    let callbacks;
    const c = createVoiceController({ stop: async () => {}, speak: (_, value) => { callbacks = value; } }, { startTimeoutMs: 5 });
    const failed = new Promise((resolve) => { const unsubscribe = c.subscribe(() => { if (c.getSnapshot().error) { unsubscribe(); resolve(); } }); });
    await c.read('value', 'a'); await failed;
    assert.equal(c.getSnapshot().status, 'idle'); assert.match(c.getSnapshot().error, /não iniciou/);
    callbacks.onStart(); assert.equal(c.getSnapshot().status, 'idle');
  });
});


describe('Open Food Facts request budget and cache', () => {
  const url = (code) => `https://world.openfoodfacts.org/api/v2/product/${code}`;
  const response = () => new Response(JSON.stringify({ product: { code: '12345678', product_name: 'Fixture', nutriments: {} } }));
  test('details and photos of the same barcode share one request and cache for fifteen minutes', async () => {
    let clock = 0, calls = 0;
    const client = createOFFTransport(async (input) => { calls += 1; assert.match(input, /image_front_url/); return response(); }, () => clock);
    await Promise.all([client.read(url('12345678') + '?fields=code,nutriments'), client.read(url('12345678') + '?fields=code,image_front_url')]);
    assert.equal(calls, 1); clock = 899999; await client.read(url('12345678')); assert.equal(calls, 1);
    clock = 900001; await client.read(url('12345678')); assert.equal(calls, 2);
  });
  test('a 429 honors Retry-After and prevents further network calls during cooldown', async () => {
    let clock = 0, calls = 0;
    const client = createOFFTransport(async () => { calls += 1; return calls === 1 ? new Response('{}', { status: 429, headers: { 'Retry-After': '120' } }) : response(); }, () => clock);
    await assert.rejects(client.read(url('12345678')), (error) => error instanceof OFFRequestError && error.retryAt === 120000);
    clock = 61000; await assert.rejects(client.read(url('87654321')), /pausadas/); assert.equal(calls, 1);
    clock = 120001; await client.read(url('12345678')); assert.equal(calls, 2);
  });
  test('cached data remains readable during a cooldown', async () => {
    let calls = 0;
    const client = createOFFTransport(async () => { calls += 1; return calls === 1 ? response() : new Response('{}', { status: 429 }); }, () => 0);
    await client.read(url('12345678'));
    await assert.rejects(client.read(url('87654321')), /limite/);
    const cached = await client.read(url('12345678')); assert.equal(cached.product.code, '12345678'); assert.equal(calls, 2);
  });
  test('local budget stops before the upstream product limit and expires with the window', async () => {
    let clock = 0, calls = 0;
    const client = createOFFTransport(async () => { calls += 1; return response(); }, () => clock);
    for (let i = 0; i < 10; i++) await client.read(url(String(11111111 + i)));
    await assert.rejects(client.read(url('99999999')), /pausadas/); assert.equal(calls, 10);
    clock = 60001; await client.read(url('99999999')); assert.equal(calls, 11);
  });
  test('aborting one subscriber does not cancel a shared response needed by another', async () => {
    let release, calls = 0;
    const client = createOFFTransport(() => { calls += 1; return new Promise((resolve) => { release = resolve; }); });
    const controller = new AbortController();
    const a = client.read(url('12345678'), controller.signal); const b = client.read(url('12345678'));
    controller.abort(); await assert.rejects(a, /cancelada/); release(response()); await b; assert.equal(calls, 1);
  });
  test('rejects foreign hosts and never caches a service failure', async () => {
    let calls = 0;
    const client = createOFFTransport(async () => { calls += 1; return new Response('{}', { status: 503 }); });
    await assert.rejects(client.read('https://example.org/api/v2/product/12345678'), /inválido/); assert.equal(calls, 0);
    await assert.rejects(client.read(url('12345678'))); await assert.rejects(client.read(url('12345678'))); assert.equal(calls, 2);
  });
});

import { illustrationKind } from './illustration-kind';
import illustrationRecords from '../data/tbca.json';
test('generic drawings identify foods and preserve preparation priorities',()=>{
  const f=(name,base='g',categories=[])=>illustrationKind({name,base,categories});
  for(const [name,kind] of [['Arroz integral, cozido','rice'],['Feijão, preto','beans'],['Pão de queijo','bread'],['Leite, vaca, desnatado','milk'],['Biscoito de queijo','biscuit'],['Bolo de laranja','cake'],['Banana, prata','banana'],['Carne, frango, cozida','poultry'],['Azeite de oliva','oil'],['Óleo de peixe','oil'],['Snacks, banana chips','package'],['Suco de uva','beverage'],['Batata, cozida','vegetables'],['Salada de macarrão','meal']])assert.equal(f(name),kind,name);
  assert.equal(f('Produto não identificado'),'package');assert.equal(f('Bebida vegetal à base de arroz'),'beverage');assert.equal(f('Produto','ml'),'beverage');assert.equal(f('BISCOITO','g'),'biscuit');
});
test('all TBCA records have a defined drawing without a photo request',()=>{
  const kinds=new Set(['rice','beans','bread','milk','cheese','meat','poultry','fish','vegetables','banana','fruit','beverage','cake','biscuit','oil','meal','package']);
  assert.equal(illustrationRecords.length,5828);
  for(const row of illustrationRecords)assert.ok(kinds.has(illustrationKind({name:row.name,base:'g',categories:row.family?[row.family]:[]})));
});

import photoCatalog from '../data/food-photos.json';
import tbcaRecords from '../data/tbca.json';
import {localFoodPhoto} from './food-photo-catalog';
import {allowedPhotoURL, jpegDimensions, downloadFoodPhoto} from '../../../../scripts/food-photo-download.mjs';

describe('curated real food photographs', () => {
  test('every photo has source, license and exact TBCA identities without duplicates', () => {
    const seen = new Set();
    const records = new Map(tbcaRecords.map(row => [row.foodCode, row]));
    assert.ok(photoCatalog.photos.length >= 9);
    for (const photo of photoCatalog.photos) {
      assert.ok(allowedPhotoURL(photo.downloadURL));
      assert.match(photo.sourceURL, /^https:\/\//);
      assert.match(photo.licenseURL, /^https:\/\/creativecommons.org\//);
      assert.ok(photo.author && photo.changes);
      for (const item of photo.foods) {
        assert.ok(!seen.has(item.code));
        seen.add(item.code);
        assert.equal(records.get(item.code).name, item.name);
        assert.equal(localFoodPhoto({code:`tbca:${item.code}`, source:'tbca'}).id, photo.id);
      }
    }
    assert.ok(seen.size >= 29);
  });
  test('fresh fruit photos never leak into recipes, brands, legacy records or invented codes', () => {
    assert.equal(localFoodPhoto({code:'tbca:BRC0029C', source:'tbca'}).id, 'morango');
    for (const row of tbcaRecords) {
      const photo = localFoodPhoto({code:`tbca:${row.foodCode}`, source:'tbca'});
      if (photo?.id === 'morango') assert.match(row.name, /^Morango, in natura/);
      if (photo?.id === 'banana') assert.match(row.name, /in natura/);
      if (photo?.id === 'arroz-integral') assert.match(row.name, /integral, cozido/);
    }
    for (const candidate of [
      {code:'tbca:BRC0029C'}, {code:'tbca:BRC0029C',source:'ibge'},
      {code:'tbca:BRC99999C',source:'tbca'}, {code:'7891234567890'},
      {code:'tbca:BRC0278C',source:'tbca'},
    ]) assert.equal(localFoodPhoto(candidate), undefined);
  });
  test('downloader rejects foreign URLs, HTML and invalid files before installing', async () => {
    for (const url of ['http://upload.wikimedia.org/a.jpg','https://upload.wikimedia.org.evil.test/a.jpg','https://name:secret@upload.wikimedia.org/a.jpg','file:///tmp/a.jpg']) {
      assert.equal(allowedPhotoURL(url), false);
      await assert.rejects(() => downloadFoodPhoto(url, () => {throw new Error('Network should not run');}), /não permitido/);
    }
    await assert.rejects(() => downloadFoodPhoto('https://upload.wikimedia.org/a.jpg', async () => new Response('<html>blocked</html>',{headers:{'Content-Type':'text/html'}})), /página/);
    await assert.rejects(() => downloadFoodPhoto('https://upload.wikimedia.org/a.jpg', async () => new Response('not a jpeg',{headers:{'Content-Type':'image/jpeg'}})), /JPEG/);
    assert.throws(() => jpegDimensions(Buffer.from('not an image')), /JPEG/);
  });
  test('blocked downloads and foreign redirects do not turn into image assets', async () => {
    let calls = 0;
    await assert.rejects(() => downloadFoodPhoto('https://upload.wikimedia.org/a.jpg', async () => {
      calls++;
      return new Response(null, {status:429});
    }), /HTTP 429/);
    assert.equal(calls, 1);
    await assert.rejects(() => downloadFoodPhoto('https://upload.wikimedia.org/a.jpg', async () => new Response(null, {status:302,headers:{location:'https://unrelated.example/a.jpg'}})), /não permitido/);
  });
  test('accepts a valid photograph response and rejects an oversized response', async () => {
    const bytes = Buffer.from('/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAEAAQADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKpAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB//9k=', 'base64');
    assert.deepEqual(jpegDimensions(bytes), {width:256, height:256});
    const received = await downloadFoodPhoto('https://upload.wikimedia.org/a.jpg', async () => new Response(bytes, {headers:{'Content-Type':'image/jpeg'}}));
    assert.deepEqual(received, bytes);
    await assert.rejects(() => downloadFoodPhoto('https://upload.wikimedia.org/a.jpg', async () => new Response(null, {headers:{'Content-Type':'image/jpeg','Content-Length':'6000000'}})), /tamanho/);
  });

});

import { buildVisualGroups } from '../../../../scripts/food-photo-groups.mjs';
import { eligibleCommonsPhoto, searchCommonsPhotos, compatiblePreparation } from '../../../../scripts/commons-food-photos.mjs';
import { mergeApprovedPhotos } from '../../../../scripts/food-photo-selection.mjs';

describe('whole-base visual catalog', () => {
  const groups = buildVisualGroups(tbcaRecords);
  const groupFor = code => groups.find(group => group.foods.some(food=>food.code===code));
  test('every collected identity is included once without modifying the nutrition data', () => {
    const before = JSON.stringify(tbcaRecords);
    const grouped = buildVisualGroups(tbcaRecords);
    const foods = grouped.flatMap(group=>group.foods);
    assert.equal(foods.length,5828);
    assert.equal(new Set(foods.map(food=>food.code)).size,5828);
    assert.equal(new Set(grouped.map(group=>group.id)).size,grouped.length);
    assert.equal(JSON.stringify(tbcaRecords),before);
    for(const group of grouped)assert.ok(group.label && group.query && group.foods.length);
  });
  test('different presentations and names do not borrow the same group blindly', () => {
    for(const [a,b] of [['BRC0018A','BRC0001A'],['BRC0018A','BRC0016A'],['BRC0029C','BRC0017G'],['BRC0060A','BRC0046A']])assert.notEqual(groupFor(a).id,groupFor(b).id);
    assert.match(groupFor('BRC0029C').query,/strawberry fresh/);
    assert.match(groupFor('BRC0060A').query,/cream crackers/);
    assert.match(groupFor('BRC0001A').query,/raw/);
  });
  const page = (changes={}) => ({pageid:123,title:'File:Raw carrots.jpg',imageinfo:[{
    mime:'image/jpeg',width:1000,height:800,url:'https://upload.wikimedia.org/a.jpg',
    extmetadata:{Artist:{value:'Example photographer'},LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'},LicenseShortName:{value:'CC BY 4.0'},ImageDescription:{value:'Raw carrots on a table'}},
    ...changes,
  }]});
  test('search metadata only becomes a candidate when attribution, license and format are suitable', () => {
    assert.equal(eligibleCommonsPhoto(page()).id,'commons-123');
    assert.equal(eligibleCommonsPhoto(page({mime:'image/svg+xml'})),null);
    assert.equal(eligibleCommonsPhoto(page({width:100})),null);
    const forbidden=page();forbidden.imageinfo[0].extmetadata.LicenseUrl.value='https://creativecommons.org/licenses/by-nc/4.0/';assert.equal(eligibleCommonsPhoto(forbidden),null);
    const ai=page();ai.imageinfo[0].extmetadata.ImageDescription.value='AI generated raw carrots';assert.equal(eligibleCommonsPhoto(ai),null);
    const author=page();delete author.imageinfo[0].extmetadata.Artist;assert.equal(eligibleCommonsPhoto(author),null);
    assert.equal(compatiblePreparation({state:'cozido'},eligibleCommonsPhoto(page())),false);
  });
  test('the public search asks for file metadata and reports upstream limits without inventing photos', async () => {
    const found=await searchCommonsPhotos({query:'raw carrots',state:'cru'},async(url,options)=>{
      const parsed=new URL(url);assert.equal(parsed.hostname,'commons.wikimedia.org');assert.equal(parsed.searchParams.get('gsrnamespace'),'6');assert.ok(!options.headers.Authorization);
      return new Response(JSON.stringify({query:{pages:[page()]}}));
    });
    assert.equal(found.length,1);
    await assert.rejects(()=>searchCommonsPhotos({query:'raw carrots',state:'cru'},async()=>new Response(null,{status:429})),/429/);
  });
  test('only explicit reviewed choices enter the app, with exact food identities', () => {
    const group=groupFor('BRC0020B');const candidate=eligibleCommonsPhoto(page());
    const collection={sourceSHA256:'fixture',groups:[{...group,candidates:[candidate]}]};
    const selection={version:1,sourceSHA256:'fixture',decisions:[{groupId:group.id,photoId:candidate.id,approved:true}]};
    const seedBefore=JSON.stringify(photoCatalog);
    const result=mergeApprovedPhotos(photoCatalog,collection,selection,tbcaRecords);
    assert.equal(JSON.stringify(photoCatalog),seedBefore);
    assert.ok(result.photos.some(photo=>photo.id==='commons-123'&&photo.foods.some(food=>food.code==='BRC0020B')));
    assert.equal(result.coverage.totalFoods,5828);
    assert.equal(result.coverage.foodsWithPhoto+result.coverage.foodsWithoutPhoto,5828);
    const empty=mergeApprovedPhotos(photoCatalog,collection,{...selection,decisions:[]},tbcaRecords);assert.equal(empty.photos.length,photoCatalog.photos.length);
    assert.throws(()=>mergeApprovedPhotos(photoCatalog,collection,{...selection,sourceSHA256:'other'},tbcaRecords),/não corresponde/);
    assert.throws(()=>mergeApprovedPhotos(photoCatalog,collection,{...selection,decisions:[{...selection.decisions[0],photoId:'unknown'}]},tbcaRecords),/não encontrada/);
  });
});
