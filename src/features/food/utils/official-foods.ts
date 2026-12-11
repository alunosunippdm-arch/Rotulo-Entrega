import records from '../data/tbca.json';
import type { Food, OfficialCriterion } from '../types/food';

export const officialSourceURL = 'https://www.tbca.net.br/';
export const officialFoodCount = records.length;

export function normalizeSearch(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
}

function toFood(row: typeof records[number]): Food {
  return {
    code: `tbca:${row.foodCode}`,
    name: row.name,
    brand: row.brand ? `TBCA · ${row.brand}` : 'TBCA · alimento e preparo',
    quantity: 'Referência por 100 g',
    category: row.family,
    categories: row.family ? [row.family] : [],
    base: 'g',
    grade: null,
    kcal: row.kcal,
    sugars: row.sugars,
    saturated: row.saturated,
    salt: null,
    protein: row.protein,
    fiber: row.fiber,
    source: 'tbca',
    fetchedAt: row.capturedAt ?? '2026-11-14T00:00:00.000Z',
    official: {
      foodCode: row.foodCode,
      preparationCode: row.preparationCode,
      preparation: row.preparation,
      reference: row.reference,
      description: row.description,
      sodium: row.sodium,
      sodiumAdded: null,
      addedSugar: row.addedSugar,
      addedSalt: row.addedSalt,
      qualityHold: row.qualityHold,
      statuses: row.statuses,
    },
  };
}

const byCode = new Map(records.map((row) => [`tbca:${row.foodCode}`, row]));
const searchIndex = records.map((row) => ({
  row,
  text: normalizeSearch(`${row.name} ${row.brand} ${row.foodCode}`),
  name: normalizeSearch(row.name).replace(/[^\p{L}\p{N}]+/gu, ' ').trim(),
}));

export function getOfficialFood(code: string): Food | undefined {
  const row = byCode.get(code);
  return row ? toFood(row) : undefined;
}

export function searchOfficialFoods(query: string, limit = 40): Food[] {
  const words = normalizeSearch(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  const phrase = words.join(' ');
  const priority = (name: string) => name.startsWith(phrase) ? 0 : name.startsWith(words[0]) ? 1 : 2;

  return searchIndex
    .filter((entry) => words.every((word) => entry.text.includes(word)))
    .sort((a, b) => priority(a.name) - priority(b.name))
    .slice(0, limit)
    .map(({ row }) => toFood(row));
}

function hasValue(value: number | null): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function officialAlternativeBlockReason(food: Food, criterion: OfficialCriterion): string | null {
  if (food.source !== 'tbca' || !food.official) return 'Esta busca usa referências da TBCA.';
  if (food.official.qualityHold) return 'Os valores desta ficha estão em revisão e não entram nas sugestões.';
  if (!food.category || String(food.official.preparationCode).startsWith('nao-mapeado:')) {
    return 'Este alimento está disponível para consulta, mas ainda não tem um grupo de preparo mapeado para sugerir alternativas.';
  }
  if (!hasValue(food[criterion])) {
    const label = criterion === 'fiber' ? 'fibras' : criterion === 'kcal' ? 'energia' : 'gorduras saturadas';
    return `A ficha não informa um valor numérico de ${label}. Escolha outro critério. Um traço não é tratado como zero.`;
  }
  return null;
}

export function findOfficialAlternatives(food: Food, criterion: OfficialCriterion): Food[] {
  if (officialAlternativeBlockReason(food, criterion)) return [];
  const baseline = food[criterion]!;
  const higher = criterion === 'fiber';
  const identity = (item: Food) => `${normalizeSearch(item.name)}|${normalizeSearch(item.brand)}`;
  const shown = new Set([identity(food)]);

  return records
    .filter((row) => !row.qualityHold && row.family === food.category && row.preparationCode === food.official!.preparationCode)
    .map(toFood)
    .filter((candidate) => candidate.code !== food.code && hasValue(candidate[criterion])
      && !isBrandAverage(candidate)
      && isMeaningfulGain(baseline, candidate[criterion]!, criterion))
    .sort((a, b) => (higher ? b[criterion]! - a[criterion]! : a[criterion]! - b[criterion]!) || a.code.localeCompare(b.code))
    .filter((candidate) => {
      const key = identity(candidate);
      if (shown.has(key)) return false;
      shown.add(key);
      return true;
    })
    .slice(0, 3);
}

function isBrandAverage(food: Food): boolean {
  return /m[eé]dia de diferentes (marcas|sabores)/i.test(food.name);
}

function isMeaningfulGain(before: number, after: number, criterion: OfficialCriterion): boolean {
  const gain = criterion === 'fiber' ? after - before : before - after;
  const minimum = criterion === 'kcal' ? 5 : 0.1;
  return gain >= minimum - 1e-9 && (before === 0 || gain / before >= 0.1 - 1e-9);
}

export function preferredOfficialCriterion(food: Food): OfficialCriterion {
  const criteria: OfficialCriterion[] = ['fiber', 'kcal', 'saturated'];
  return criteria.find((criterion) => findOfficialAlternatives(food, criterion).length > 0)
    ?? criteria.find((criterion) => hasValue(food[criterion]))
    ?? 'fiber';
}

export function officialAlternativesEmptyMessage(food: Food, criterion: OfficialCriterion): string {
  return officialAlternativeBlockReason(food, criterion)
    ?? 'Não encontramos outra opção com melhora neste critério entre os preparos mapeados. Tente outro critério. Isso não significa que não existam outras opções.';
}
