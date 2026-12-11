import { nutrientNumber, missingNutrientLabel, referenceNutrientKeys } from './nutrient-display';
import type { Food } from '../types/food';

export function parseAmount(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount > 0 && amount <= 10000 ? amount : null;
}
export function scaleValue(value: number | null | undefined, amount: number): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value * amount / 100 : null;
}
export function portionRows(food: Food, amount: number) {
  return [
    { label: 'Energia', value: food.kcal, unit: 'kcal' },
    { label: 'Açúcares totais', value: food.sugars, unit: 'g' },
    { label: 'Gorduras saturadas', value: food.saturated, unit: 'g' },
    { label: 'Fibras', value: food.fiber, unit: 'g' },
    { label: 'Proteínas', value: food.protein, unit: 'g' },
    ...(food.source === 'tbca' ? [
      { label: 'Sódio', value: food.official?.sodium, unit: 'mg' },
      { label: 'Açúcar adicionado', value: food.official?.addedSugar, unit: 'g' },
    ] : [{ label: 'Sal', value: food.salt, unit: 'g' }]),
  ].map((row) => ({ ...row, value: scaleValue(row.value, amount), status: food.official?.statuses?.[referenceNutrientKeys[row.label]] }));
}
export function portionNumber(value: number): string {
  return nutrientNumber(value);
}
export function portionSpeech(food: Food, amount: number): string {
  const unit = food.base === 'ml' ? 'mililitros' : 'gramas';
  const rows = portionRows(food, amount).map((row) => `${row.label}: ${row.value === null ? missingNutrientLabel(row.status).toLocaleLowerCase('pt-BR') : `${portionNumber(row.value)} ${row.unit === 'kcal' ? 'quilocalorias' : row.unit === 'mg' ? 'miligramas' : 'gramas'}`}.`).join(' ');
  const source = food.source === 'tbca' ? 'Referência genérica da TBCA, sem vínculo com uma marca.' : food.source ? 'Referência anterior. Consulte novamente pelo nome na TBCA.' : 'Fonte: Open Food Facts, uma base colaborativa. Confira o rótulo da embalagem.';
  return `${food.name}. Quantidade informada: ${portionNumber(amount)} ${unit}. ${rows} ${source} Estes valores são uma estimativa proporcional aos dados da fonte, não uma medição do consumo.`;
}
