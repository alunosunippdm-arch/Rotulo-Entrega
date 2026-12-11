import {describe,test} from 'node:test';
import assert from 'node:assert/strict';
import records from '../data/tbca.json';
import {officialFoodCount,getOfficialFood,searchOfficialFoods,findOfficialAlternatives,officialAlternativesEmptyMessage,preferredOfficialCriterion} from './official-foods';
import mappings from '../data/tbca-alternative-groups.json';
import autoMappings from '../data/tbca-auto-groups.json';
import {lookupFood} from './food-api';
import {parseFood} from '../../profile/library';
import {officialEvidence,compareEvidence} from '../../../../backend/comparison.ts';
describe('TBCA references',()=>{
 test('all parsed identities preserve provenance and profile serialization',()=>{assert.equal(officialFoodCount,5828);assert.equal(new Set(records.map(r=>r.foodCode)).size,5828);for(const r of records){assert.match(r.foodCode,/^BRC\d+[A-Z]$/);assert.match(r.sourceSHA256,/^[a-f0-9]{64}$/);assert.match(r.reference,/^https:\/\/www.tbca.net.br\/base-dados\//);const f=getOfficialFood(`tbca:${r.foodCode}`);assert.deepEqual(parseFood(f),f);assert.equal(f.base,'g');assert.equal(f.grade,null);assert.equal(f.sugars,null);assert.equal(f.salt,null);for(const k of ['kcal','protein','fiber','saturated','sodium','addedSugar','addedSalt'])assert.ok(r[k]===null||(Number.isFinite(r[k])&&r[k]>=0));}});
 test('canonical values agree on app and server',()=>{const f=getOfficialFood('tbca:BRC0018A');assert.equal(f.kcal,131);assert.equal(f.official.sodium,1.58);assert.equal(f.official.addedSugar,0);for(const row of records){const f=getOfficialFood(`tbca:${row.foodCode}`),e=officialEvidence(row,f.code);for(const k of ['kcal','sugars','saturated','fiber','protein','category'])assert.equal(f[k],e[k]);assert.equal(f.official.preparationCode,e.preparation);}});
 test('search handles accents without inventing or relabeling legacy foods',()=>{assert.deepEqual(searchOfficialFoods('feijão').map(f=>f.code),searchOfficialFoods(' FEIJAO ').map(f=>f.code));assert.ok(searchOfficialFoods('arroz integral').some(f=>f.code==='tbca:BRC0016A'));assert.deepEqual(searchOfficialFoods(''),[]);assert.deepEqual(searchOfficialFoods('inexistente-xyz'),[]);assert.equal(getOfficialFood('ibge:6300101:99'),undefined);});
 test('alternatives require mapped preparation and strict known improvement',()=>{const f=getOfficialFood('tbca:BRC0018A');assert.ok(findOfficialAlternatives(f,'fiber').some(f=>f.code==='tbca:BRC0016A'));for(const goal of ['fiber','kcal','saturated'])for(const c of findOfficialAlternatives(f,goal)){assert.equal(c.category,f.category);assert.equal(c.official.preparationCode,f.official.preparationCode);assert.notEqual(c.code,f.code);assert.ok(goal==='fiber'?c[goal]>f[goal]:c[goal]<f[goal]);}for(const changed of [{source:undefined},{category:null},{fiber:null}])assert.deepEqual(findOfficialAlternatives({...f,...changed},'fiber'),[]);});
 test('quarantines and traces cannot enter ranking or become zero',()=>{assert.equal(records.filter(r=>r.qualityHold).length,30);for(const r of records.filter(r=>r.qualityHold)){const f=getOfficialFood(`tbca:${r.foodCode}`);assert.equal(f.kcal,null);assert.equal(f.fiber,null);assert.deepEqual(findOfficialAlternatives(f,'fiber'),[]);}const avocado=getOfficialFood('tbca:BRC0001C');assert.equal(avocado.official.statuses.sodium,'trace');assert.equal(avocado.official.sodium,null);});
 test('lookup stays offline and missing identities fail clearly',async()=>{assert.equal((await lookupFood('tbca:BRC0016A')).official.foodCode,'BRC0016A');await assert.rejects(()=>lookupFood('tbca:BRC999999A'),/TBCA/);});
});

describe('TBCA alternative coverage', () => {
 const byCode = new Map(records.map(row => [row.foodCode, row]));
 const food = code => getOfficialFood(`tbca:${code}`);
 const criteria = ['fiber', 'kcal', 'saturated'];

 test('the explicit map matches the runtime data and exact source identities', () => {
  const codes = new Set();
  assert.equal(mappings.groups.length, 79);
  for (const group of mappings.groups) {
   assert.ok(group.foods.length >= 2);
   for (const item of group.foods) {
    assert.ok(!codes.has(item.code), `Duplicate assignment: ${item.code}`);
    codes.add(item.code);
    const row = byCode.get(item.code);
    assert.equal(row.name, item.name);
    assert.equal(row.family, group.family);
    assert.equal(row.preparationCode, group.preparationCode);
    assert.equal(row.qualityHold, false);
   }
  }
  assert.equal(codes.size, 219);
  const autoCodes = new Set(autoMappings.groups.flatMap(group => group.foods.map(item => item.code)));
  for (const row of records) assert.equal(Boolean(row.family), codes.has(row.foodCode) || autoCodes.has(row.foodCode));
 });

 test('expanded groups match the runtime data and never touch the hand-made ones', () => {
  const manual = new Set(mappings.groups.flatMap(group => group.foods.map(item => item.code)));
  const seenCodes = new Set();
  const seenKeys = new Set();
  assert.equal(autoMappings.groups.length, 380);
  for (const group of autoMappings.groups) {
   assert.ok(group.preparationCode.startsWith('auto-'));
   assert.ok(group.family.length <= 39 && group.preparationCode.length <= 52 && /^[a-z0-9-]+$/.test(group.preparationCode));
   const key = `${group.family}|${group.preparationCode}`;
   assert.ok(!seenKeys.has(key), `Duplicate group: ${key}`);
   seenKeys.add(key);
   assert.ok(new Set(group.foods.map(item => `${item.name.trim()}|${byCode.get(item.code).brand}`)).size >= 2, `Indistinguishable group: ${key}`);
   for (const item of group.foods) {
    assert.ok(!manual.has(item.code), `Hand-made code reassigned: ${item.code}`);
    assert.ok(!seenCodes.has(item.code), `Duplicate assignment: ${item.code}`);
    seenCodes.add(item.code);
    const row = byCode.get(item.code);
    assert.equal(row.name, item.name);
    assert.equal(row.family, group.family);
    assert.equal(row.preparationCode, group.preparationCode);
    assert.equal(row.qualityHold, false);
   }
  }
  assert.equal(seenCodes.size, 1534);
 });

 test('expanded groups keep raw/cooked, frying, salt, oil and sugar states identical', () => {
  const plain = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const states = {
   raw: /\b(cru|crua|crus|cruas)\b/, cooked: /\bcozid[oa]s?\b/, fried: /\bfrit[oa]s?\b/, grilled: /\bgrelhad[oa]s?\b/,
   roasted: /\bassad[oa]s?\b/, sauteed: /\brefogad[oa]s?\b/, salted: /\bc\/ sal\b/, unsalted: /\bs\/ sal\b/,
   oil: /\bc\/ oleo\b/, noOil: /\bs\/ oleo\b/, sugar: /\bc\/ acucar\b/, noSugar: /\bs\/ acucar\b/,
  };
  for (const group of autoMappings.groups) {
   for (const [state, pattern] of Object.entries(states)) {
    const values = new Set(group.foods.map(item => pattern.test(plain(item.name))));
    assert.equal(values.size, 1, `${group.family} / ${group.preparationCode}: ${state}`);
   }
  }
 });

 test('suggestions are material improvements and never brand averages', () => {
  for (const row of records) {
   const baseline = food(row.foodCode);
   for (const criterion of criteria) {
    for (const candidate of findOfficialAlternatives(baseline, criterion)) {
     const gain = criterion === 'fiber' ? candidate[criterion] - baseline[criterion] : baseline[criterion] - candidate[criterion];
     assert.ok(gain >= (criterion === 'kcal' ? 5 : 0.1) - 1e-9, `${baseline.code} -> ${candidate.code}: gain ${gain}`);
     assert.ok(baseline[criterion] === 0 || gain / baseline[criterion] >= 0.1 - 1e-9, `${baseline.code} -> ${candidate.code}: relative gain`);
     assert.doesNotMatch(candidate.name, /m[eé]dia de diferentes (marcas|sabores)/i);
    }
   }
  }
 });

 test('suggestions are never indistinguishable from the chosen food or from each other', () => {
  for (const row of records) {
   const baseline = food(row.foodCode);
   for (const criterion of criteria) {
    const shown = new Set([`${baseline.name}|${baseline.brand}`]);
    for (const candidate of findOfficialAlternatives(baseline, criterion)) {
     const key = `${candidate.name}|${candidate.brand}`;
     assert.ok(!shown.has(key), `${baseline.code} -> ${candidate.code}`);
     shown.add(key);
    }
   }
  }
 });

 test('all suggestions agree with the server and never cross source, preparation or unit', () => {
  let checked = 0;
  for (const row of records) {
   const baseline = food(row.foodCode);
   for (const criterion of criteria) {
    const candidates = findOfficialAlternatives(baseline, criterion);
    assert.ok(candidates.length <= 3);
    assert.equal(new Set(candidates.map(item => item.code)).size, candidates.length);
    for (const candidate of candidates) {
     const targetRow = byCode.get(candidate.official.foodCode);
     assert.equal(candidate.source, 'tbca');
     assert.equal(candidate.base, 'g');
     assert.equal(candidate.category, baseline.category);
     assert.equal(candidate.official.preparationCode, baseline.official.preparationCode);
     assert.equal(candidate.official.qualityHold, false);
     assert.ok(Number.isFinite(candidate[criterion]));
     assert.ok(criterion === 'fiber' ? candidate[criterion] > baseline[criterion] : candidate[criterion] < baseline[criterion]);
     const evidence = compareEvidence([
      officialEvidence(row, baseline.code), officialEvidence(targetRow, candidate.code),
     ], criterion);
     assert.equal(evidence.winner, candidate.code);
     assert.deepEqual(evidence.reasons, []);
     checked++;
    }
   }
  }
  assert.ok(checked > 300, `Only ${checked} verified results`);
 });

 test('raw, broth, salt, fruit preserves and dairy mixtures stay separated', () => {
  const incompatible = [
   ['BRC0018A', 'BRC0001A'],                           
   ['BRC0018A', 'BRC0529A'],                                   
   ['BRC0001T', 'BRC0254T'],                               
   ['BRC0209A', 'BRC0208A'],                           
   ['BRC0007C', 'BRC0278C'],                                                
   ['BRC0020G', 'BRC0109G'],                                         
   ['BRC0070G', 'BRC0146G'],                              
   ['BRC0038N', 'BRC0052G'],                                 
  ];
  for (const [a, b] of incompatible) {
   for (const criterion of criteria) {
    assert.ok(!findOfficialAlternatives(food(a), criterion).some(item => item.code === `tbca:${b}`));
    assert.ok(!findOfficialAlternatives(food(b), criterion).some(item => item.code === `tbca:${a}`));
   }
  }
 });

 test('additional common foods have working examples, without promising every criterion', () => {
  for (const code of ['BRC0020G', 'BRC0044G', 'BRC0060A', 'BRC0052G', 'BRC0007C', 'BRC0209A', 'BRC0003A']) {
   const baseline = food(code);
   const hasAlternative = criteria.some(criterion => findOfficialAlternatives(baseline, criterion).length > 0);
   assert.ok(hasAlternative, baseline.name);
   assert.ok(findOfficialAlternatives(baseline, preferredOfficialCriterion(baseline)).length > 0);
  }
 });

 test('empty results distinguish unknown grouping, missing values, review and no improvement', () => {
  const baseline = food('BRC0018A');
  assert.match(officialAlternativesEmptyMessage({...baseline, category:null}, 'fiber'), /grupo de preparo/);
  assert.match(officialAlternativesEmptyMessage({...baseline, fiber:null}, 'fiber'), /valor numérico/);
  assert.match(officialAlternativesEmptyMessage({...baseline, official:{...baseline.official,qualityHold:true}}, 'fiber'), /revisão/);
  assert.match(officialAlternativesEmptyMessage(baseline, 'fiber'), /entre os preparos mapeados/);
  for (const value of [null, NaN, Infinity, -1]) {
   assert.deepEqual(findOfficialAlternatives({...baseline, fiber:value}, 'fiber'), []);
  }
  assert.deepEqual(findOfficialAlternatives(food('BRC0020G'), 'sugars'), []);
 });
});
