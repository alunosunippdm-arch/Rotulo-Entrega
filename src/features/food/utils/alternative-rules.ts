import type { Food } from '../types/food';
import { nutrientNumber } from './nutrient-display';

export const alternativeMetrics = ['sugars', 'saturated', 'salt', 'protein', 'fiber'] as const;
export type AlternativeMetric = typeof alternativeMetrics[number];
const broad = new Set(['en:foods', 'en:beverages', 'en:dairy', 'en:snacks', 'en:desserts', 'en:groceries', 'en:plant-based-foods', 'en:plant-based-foods-and-beverages', 'en:breakfasts', 'en:sweet-snacks']);
const labels: Record<AlternativeMetric, string> = { sugars: 'açúcares', saturated: 'gorduras saturadas', salt: 'sal', protein: 'proteínas', fiber: 'fibras' };
function valid(value: number | null): value is number { return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100; }
const higher = (metric: AlternativeMetric) => metric === 'protein' || metric === 'fiber';
export function alternativeCategory(food: Food): string | null {
  const families = ['en:colas', 'en:yogurts', 'en:milks', 'en:breads', 'en:breakfast-cereals', 'en:biscuits', 'en:fruit-juices', 'en:sodas', 'en:carbonated-drinks'];
  return families.find((category) => food.categories.includes(category)) ?? food.category;
}
export function alternativeBlockReason(food: Food, metric: AlternativeMetric = 'sugars'): string | null {
  if (food.source !== undefined) return 'Esta referência usa as alternativas próprias da tabela da TBCA.';
  if (!alternativeCategory(food) || broad.has(alternativeCategory(food)!)) return 'A categoria está ausente ou é ampla demais para confirmar uma alternativa semelhante.';
  if (!valid(food[metric])) return `O rótulo não informa um valor válido de ${labels[metric]}. Escolha outro critério ou compare os dados manualmente.`;
  return null;
}
export function alternativeEvidence(food: Food, candidate: Food, metric: AlternativeMetric = 'sugars') {
  if (alternativeBlockReason(food, metric) || alternativeBlockReason(candidate, metric) || candidate.code === food.code || candidate.base !== food.base || !candidate.categories.includes(alternativeCategory(food)!)) return [];
  for (const key of alternativeMetrics) {
    const before = food[key], after = candidate[key];
    if (before !== null && !valid(before) || after !== null && !valid(after)) return [];
    if (!valid(before) || !valid(after)) continue;
    const gain = higher(key) ? after - before : before - after;
    if (gain < -1e-8) return [];
  }
  const before = food[metric]!, after = candidate[metric]!;
  const gain = higher(metric) ? after - before : before - after;
  if (gain < (metric === 'salt' ? 0.01 : 0.1) - 1e-8 || before > 0 && gain / before < 0.1 - 1e-8) return [];
  return [{ metric, before, after, relative: before === 0 ? 1 : gain / before }];
}
export function selectAlternatives(food: Food, candidates: Food[], metric: AlternativeMetric = 'sugars'): Food[] {
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    if (seen.has(candidate.code) || !alternativeEvidence(food, candidate, metric).length) return false;
    seen.add(candidate.code); return true;
  }).sort((a, b) => (higher(metric) ? b[metric]! - a[metric]! : a[metric]! - b[metric]!) || a.code.localeCompare(b.code)).slice(0, 3);
}
export function alternativeMissing(food: Food, candidate: Food): string {
  return alternativeMetrics.filter((metric) => !valid(food[metric]) || !valid(candidate[metric])).map((metric) => labels[metric]).join(', ');
}
export function alternativeExplanation(food: Food, candidate: Food, metric: AlternativeMetric = 'sugars'): string {
  const evidence = alternativeEvidence(food, candidate, metric)[0];
  if (!evidence) return 'Não há diferença confirmada para este critério.';
  return `${higher(metric) ? 'Mais' : 'Menos'} ${labels[metric]}: ${nutrientNumber(evidence.after)} g, em vez de ${nutrientNumber(evidence.before)} g, por 100 ${food.base}.`;
}
export function alternativeCaution(food: Food, candidate: Food): string {
  const missing = alternativeMissing(food, candidate);
  return `${missing ? `Comparação parcial: faltam dados de ${missing} em pelo menos um rótulo. ` : ''}Nos demais nutrientes com dados nos dois rótulos não houve piora. Isso não define a opção mais saudável. Confira ingredientes e alérgenos.`;
}
export function alternativeSpeech(food: Food, candidate: Food, metric: AlternativeMetric = 'sugars'): string {
  if (!alternativeEvidence(food, candidate, metric).length) return 'Não há uma alternativa confirmada neste critério.';
  const unitText = alternativeExplanation(food, candidate, metric).replace(/\bg\b/g, 'gramas').replace(/\bml\b/g, 'mililitros');
  return `Uma opção para comparar com ${food.name}: ${candidate.name}. ${candidate.brand ? `Marca: ${candidate.brand}. ` : ''}${unitText} ${alternativeCaution(food, candidate)} Fonte: Open Food Facts. Disponibilidade na sua região não confirmada.`;
}
