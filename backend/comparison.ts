import { energyKcal } from '../src/features/food/utils/nutrient-display.ts';
export const goals = ['fiber', 'saturated', 'sugars', 'kcal'] as const;
export type Goal = typeof goals[number];
export type EvidenceFood = {
  code: string; name: string; source: 'TBCA' | 'Open Food Facts';
  base: 'g' | 'ml'; category: string | null; categories: string[];
  preparation: number | string | null; reference: string;
  kcal: number | null; sugars: number | null; saturated: number | null;
  fiber: number | null; protein: number | null;
};
export function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
export function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}
export function string(value: unknown): string { return typeof value === 'string' ? value.slice(0, 250) : ''; }
export function parseInput(body: unknown): { codes: [string, string]; goal: Goal } {
  const value = record(body);
  const codes = value.codes;
  if (!Array.isArray(codes) || codes.length !== 2 || codes.some((code) => typeof code !== 'string' || !/^(\d{8,14}|tbca:BRC\d{4,6}[A-Z])$/.test(code))) throw new Error('Selecione dois alimentos válidos.');
  if (codes[0] === codes[1]) throw new Error('Escolha dois alimentos diferentes.');
  if (!goals.includes(value.goal as Goal)) throw new Error('Escolha um critério de comparação.');
  return { codes: codes as [string, string], goal: value.goal as Goal };
}

const broad = new Set(['en:foods', 'en:plant-based-foods', 'en:plant-based-foods-and-beverages', 'en:snacks', 'en:sweet-snacks', 'en:groceries', 'en:breakfasts', 'en:desserts', 'en:beverages']);
export function brandedEvidence(value: unknown, code: string): EvidenceFood {
  const p = record(value);
  const n = record(p.nutriments);
  const name = string(p.product_name_pt) || string(p.product_name);
  const categories = Array.isArray(p.categories_tags) ? p.categories_tags.filter((v): v is string => typeof v === 'string').slice(0, 80) : [];
  if (!name || /\b(novalgina|dipirona|paracetamol|ibuprofeno|medicamento|medicine|pharmaceutical)\b/i.test(name) || categories.some((c) => /medicines|medications|pharmaceutical/.test(c))) throw new Error('Este cadastro não identifica um alimento adequado para comparação.');
  const food: EvidenceFood = {
    code, name, source: 'Open Food Facts',
    base: categories.includes('en:beverages') || p.nutrition_data_per === '100ml' || p.product_quantity_unit === 'ml' ? 'ml' : 'g',
    category: [...categories].reverse().find((c) => /^en:[a-z0-9-]+$/.test(c) && !broad.has(c)) ?? null,
    categories, preparation: null, reference: `https://world.openfoodfacts.org/product/${code}`,
    kcal: energyKcal(n),
    sugars: numberOrNull(n.sugars_100g), saturated: numberOrNull(n['saturated-fat_100g']),
    fiber: numberOrNull(n.fiber_100g), protein: numberOrNull(n.proteins_100g),
  };
  if ([food.kcal, food.sugars, food.saturated, food.fiber, food.protein].every((v) => v === null)) throw new Error('Este cadastro não tem dados nutricionais para analisar.');
  return food;
}
export function officialEvidence(row: Record<string, unknown>, code: string): EvidenceFood {
  const name = string(row.name);
  const category = row.qualityHold ? null : typeof row.family === 'string' ? row.family : null;
  const number = (v: unknown) => row.qualityHold ? null : numberOrNull(v);
  return {code, name, source: 'TBCA', base: 'g', category, categories: category ? [category] : [], preparation: typeof row.preparationCode === 'string' ? row.preparationCode : null, reference: string(row.reference),
    kcal: number(row.kcal), sugars: null, saturated: number(row.saturated), fiber: number(row.fiber), protein: number(row.protein)};
}

export function compareEvidence(foods: [EvidenceFood, EvidenceFood], goal: Goal) {
  const [a, b] = foods;
  const reasons: string[] = [];
  if (a.base !== b.base) reasons.push('As bases de medida são diferentes.');
  if (a.source !== b.source) reasons.push('Uma referência genérica e um rótulo de marca não confirmam uma troca equivalente.');
  const sameCategory = Boolean(a.category && b.categories.includes(a.category)) || Boolean(b.category && a.categories.includes(b.category));
  if (!sameCategory) reasons.push('As categorias não coincidem ou não estão informadas.');
  if (a.source === 'TBCA' && b.source === 'TBCA' && a.preparation !== b.preparation) reasons.push('Os preparos são diferentes.');
  const av = a[goal], bv = b[goal];
  if (av === null || bv === null) reasons.push('Falta o nutriente escolhido em pelo menos um dos alimentos.');
  const difference = a.base === b.base && av !== null && bv !== null ? Math.abs(av - bv) : null;
  const winner = reasons.length || difference === null || difference === 0 ? null : goal === 'fiber' ? (av! > bv! ? a.code : b.code) : (av! < bv! ? a.code : b.code);
  if (difference === 0) reasons.push('Os valores do critério escolhido são iguais.');
  return { goal, foods, difference, unit: goal === 'kcal' ? 'kcal' : 'g', winner, reasons };
}

export const explanationSchema = {
  type: 'object', additionalProperties: false,
  properties: { summary: { type: 'string' }, suggestion: { type: 'string' }, attention: { type: 'string' } },
  required: ['summary', 'suggestion', 'attention'],
};
export function parseExplanation(body: unknown): { summary: string; suggestion: string; attention: string } {
  const value = record(body);
  for (const key of ['summary', 'suggestion', 'attention']) {
    const text = value[key];
    if (typeof text !== 'string' || !text.trim() || text.length > 1400 || /\d/.test(text)) throw new Error('A IA não retornou uma explicação válida. Tente novamente.');
  }
  return { summary: value.summary as string, suggestion: value.suggestion as string, attention: value.attention as string };
}
