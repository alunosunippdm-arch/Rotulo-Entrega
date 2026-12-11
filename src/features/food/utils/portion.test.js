import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAmount, portionRows, portionSpeech, portionNumber } from './portion';

const food = { code: '12345678', name: 'Alimento de teste', base: 'g', kcal: 400, sugars: 0, saturated: 2, fiber: null, protein: 6, salt: 0.5 };
test('portion accepts decimal comma and rejects invalid or ambiguous amounts', () => {
  assert.equal(parseAmount('30,5'), 30.5); assert.equal(parseAmount('0.01'), 0.01);
  for (const value of ['', '0', '-1', '1e3', '10.000', '12 g', 'Infinity', '10001', '1,2,3']) assert.equal(parseAmount(value), null, value);
});
test('portion preserves missing nutrients, genuine zeros, stored 100g data and liquid unit', () => {
  const rows = portionRows(food, 30);
  assert.equal(rows.find((row) => row.label === 'Energia').value, 120);
  assert.equal(rows.find((row) => row.label === 'Açúcares totais').value, 0);
  assert.equal(rows.find((row) => row.label === 'Fibras').value, null);
  assert.equal(food.kcal, 400);
  const speech = portionSpeech({ ...food, base: 'ml' }, 250);
  assert.match(speech, /250 mililitros/); assert.match(speech, /Fibras: não informado/);
  assert.match(speech, /Açúcares totais: 0 gramas/);
});
test('TBCA sodium columns remain separate and small traces do not round to zero', () => {
  const rows = portionRows({ ...food, source: 'tbca', official: { sodium: 20, addedSugar: null } }, 50);
  assert.equal(rows.find((row) => row.label === 'Sódio').value, 10);
  assert.equal(rows.find((row) => row.label === 'Açúcar adicionado').value, null);
  assert.equal(rows.some((row) => row.label === 'Sal'), false);
  assert.equal(portionNumber(0.001), '0,001');
  assert.equal(portionNumber(0.0001), 'menos de 0,001');
});

test('TBCA trace is spoken as trace and never as zero',()=>{const speech=portionSpeech({...food,source:'tbca',official:{sodium:null,addedSugar:0,statuses:{sodium:'trace'}}},100);assert.match(speech,/Sódio: traço/);assert.match(speech,/Açúcar adicionado: 0 gramas/);});
