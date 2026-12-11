import { offJSON, OFFRequestError } from './off-transport';
import type { AlternativeMetric } from './alternative-rules';
import { energyKcal, nutrientNumber } from './nutrient-display';
import { alternativeBlockReason, alternativeCategory, selectAlternatives } from './alternative-rules';
import type { Food } from '../types/food';
import { getOfficialFood } from './official-foods';

const fields = 'code,product_name,product_name_pt,brands,quantity,categories_tags,nutriments,nutriscore_grade,nutrition_grades,nutrition_data_per,product_quantity_unit';
const broadCategories = new Set(['en:foods','en:plant-based-foods-and-beverages','en:plant-based-foods','en:snacks','en:sweet-snacks','en:groceries','en:breakfasts','en:desserts','en:beverages']);

function object(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return {};
  return value as Record<string, unknown>;
}
function text(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.filter((x) => typeof x === 'string').join(', ');
  return '';
}
function nutrient(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return value;
}
export function parseFood(value: unknown): Food | null {
  const p = object(value);
  const n = object(p.nutriments);
  const code = text(p.code);
  const name = text(p.product_name_pt) || text(p.product_name);
  if (!code || !name) return null;
  const categories = Array.isArray(p.categories_tags) ? p.categories_tags.filter((x): x is string => typeof x === 'string') : [];
  const category = [...categories].reverse().find((x) => /^en:[a-z0-9-]+$/.test(x) && !broadCategories.has(x)) ?? null;
  const rawGrade = (text(p.nutriscore_grade) || text(p.nutrition_grades)).toLowerCase();
  const grade = /^[a-e]$/.test(rawGrade) ? rawGrade : null;
  return {
    code, name, brand: text(p.brands), quantity: text(p.quantity), categories, category,
    base: categories.includes('en:beverages') || text(p.nutrition_data_per) === '100ml' || text(p.product_quantity_unit) === 'ml' ? 'ml' : 'g',
    grade, kcal: energyKcal(n),
    sugars: nutrient(n.sugars_100g), saturated: nutrient(n['saturated-fat_100g']), salt: nutrient(n.salt_100g),
    protein: nutrient(n.proteins_100g), fiber: nutrient(n.fiber_100g), fetchedAt: new Date().toISOString(),
  };
}
class FoodAPIError extends Error {}
export class FoodNotFoundError extends FoodAPIError {}

async function getJSON(url: string, signal?: AbortSignal, productLookup = false): Promise<Record<string, unknown>> {
  if (signal?.aborted) throw new Error('Consulta cancelada.');
  try {
    return await offJSON(url, signal);
  } catch (error) {
    if (error instanceof OFFRequestError) {
      if (error.status === 404 && productLookup) throw new FoodNotFoundError('Este código de barras não foi encontrado no Open Food Facts. Você pode consultar um alimento genérico pelo nome na tabela da TBCA.');
      if (error.status === 429) throw new FoodAPIError(error.message);
      if (error.status === 401 || error.status === 403) throw new FoodAPIError(`O serviço recusou o acesso à consulta (HTTP ${error.status}). Tente novamente mais tarde.`);
      throw new FoodAPIError(`A consulta ao Open Food Facts falhou (HTTP ${error.status}). Tente novamente em instantes.`);
    }
    if (signal?.aborted) throw new Error('Consulta cancelada.');
    throw new Error('Não foi possível consultar a base. Confira sua conexão e tente novamente.');
  }
}
export async function lookupFood(code: string, signal?: AbortSignal): Promise<Food> {
  if (code.startsWith('ibge:')) throw new Error('Referência anterior. Pesquise o alimento pelo nome na TBCA para consultar a nova base.');
  if (code.startsWith('tbca:')) {
    const food = getOfficialFood(code);
    if (!food) throw new Error('Alimento não encontrado na edição da TBCA. Pesquise pelo nome.');
    return food;
  }
  if (!/^\d{8,14}$/.test(code)) throw new Error('Digite um código de barras com 8 a 14 números.');
  const response = await getJSON(`https://world.openfoodfacts.org/api/v2/product/${code}?fields=${fields}`, signal, true);
  if (response.status === 0) throw new FoodNotFoundError('Este código de barras não foi encontrado no Open Food Facts. Você pode consultar um alimento genérico pelo nome na tabela da TBCA.');
  const food = parseFood(response.product);
  if (!food) throw new Error('O cadastro retornado não tem identificação suficiente para exibir o alimento. Tente outro produto ou consulte a tabela da TBCA pelo nome.');
  return food;
}
export async function searchFoods(query: string, signal?: AbortSignal): Promise<Food[]> {
  const response = await getJSON(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(query)}&page_size=24`, signal);
  if (!Array.isArray(response.hits)) throw new Error('A busca está indisponível no momento. Tente novamente.');
  return response.hits.map(parseFood).filter((food): food is Food => food !== null);
}
export async function findAlternatives(food: Food, signal?: AbortSignal, metric: AlternativeMetric = 'sugars'): Promise<Food[]> {
  if (alternativeBlockReason(food, metric)) return [];
  const candidates = await searchFoods(`categories_tags:"${alternativeCategory(food)}"`, signal);
  const seen = new Set<string>();
  const unique = candidates.filter((candidate) => {
    if (candidate.code === food.code || seen.has(candidate.code)) return false;
    seen.add(candidate.code); return true;
  });
  const promising = selectAlternatives(food, unique, metric);
  const shortlist = promising.length ? promising : unique.slice(0, 3);
  const detailed: Food[] = [];
  for (const candidate of shortlist) {
    try { detailed.push(await lookupFood(candidate.code, signal)); }
    catch (error) { if (!(error instanceof FoodNotFoundError)) throw error; }
  }
  return selectAlternatives(food, detailed.filter((candidate): candidate is Food => candidate !== null), metric);
}
export function formatNutrient(value: number | null, digits = 2): string {
  return nutrientNumber(value, digits);
}
export function categoryLabel(category: string | null): string {
  if (!category) return 'Categoria não informada';
  return category.replace(/^en:/, '').replace(/-/g, ' ');
}
