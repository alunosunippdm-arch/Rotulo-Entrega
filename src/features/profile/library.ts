import type { Food } from '../food/types/food';

export class LibraryError extends Error {}

export type Library = { foods: Record<string, Food>; history: string[]; saved: string[]; comparison: string[] };
export type LibraryAction =
  | { type: 'record'; food: Food }
  | { type: 'save' | 'unsave' | 'compare'; code: string; food?: Food }
  | { type: 'clearComparison' };
export type LibraryOperation = { id: string; action: LibraryAction };
export const emptyLibrary = (): Library => ({ foods: {}, history: [], saved: [], comparison: [] });

const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const codePattern = /^(?:\d{8,14}|ibge:\d{1,10}:\d{1,4}|tbca:BRC\d{4,6}[A-Z])$/;
const nutrient = (v: unknown) => v === null || (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1000000);
const text = (v: unknown, max = 500): v is string => typeof v === 'string' && v.length <= max;

export function parseFood(value: unknown): Food {
  if (!isObject(value) || !text(value.code) || !codePattern.test(value.code) || !text(value.name) || !value.name.trim()
    || !text(value.brand) || !text(value.quantity) || !text(value.fetchedAt, 100)
    || !['g', 'ml'].includes(String(value.base)) || !(value.category === null || text(value.category))
    || !(value.grade === null || (typeof value.grade === 'string' && /^[a-e]$/.test(value.grade)))
    || !Array.isArray(value.categories) || value.categories.length > 40 || !value.categories.every((v) => text(v, 200))
    || !['kcal', 'sugars', 'saturated', 'salt', 'protein', 'fiber'].every((key) => nutrient(value[key]))) {
    throw new LibraryError('Os dados do alimento são inválidos. Consulte o alimento novamente.');
  }
  const food: Food = {
    code: value.code, name: value.name, brand: value.brand, quantity: value.quantity,
    fetchedAt: value.fetchedAt, base: value.base as Food['base'], category: value.category as string | null,
    grade: value.grade as string | null, categories: value.categories as string[],
    kcal: value.kcal as number | null, sugars: value.sugars as number | null,
    saturated: value.saturated as number | null, salt: value.salt as number | null,
    protein: value.protein as number | null, fiber: value.fiber as number | null,
  };
  if (value.code.startsWith('tbca:')) {
    const o=value.official;
    if(value.source!=='tbca'||!isObject(o)||typeof o.foodCode!=='string'||value.code!==`tbca:${o.foodCode}`||!text(o.preparationCode,200)||!text(o.preparation,2000)||!text(o.reference,2000)||!text(o.description,4000)||!nutrient(o.sodium)||!nutrient(o.addedSugar)||!nutrient(o.addedSalt)||typeof o.qualityHold!=='boolean'||!isObject(o.statuses)||Object.keys(o.statuses).length>10||!Object.values(o.statuses).every(s=>typeof s==='string'&&['numeric','trace','missing','below-limit','review'].includes(s))) throw new LibraryError('Referência TBCA inválida.');
    food.source='tbca';
    food.official={foodCode:o.foodCode,preparationCode:o.preparationCode,preparation:o.preparation,reference:o.reference,description:o.description,sodium:o.sodium as number|null,sodiumAdded:null,addedSugar:o.addedSugar as number|null,addedSalt:o.addedSalt as number|null,qualityHold:o.qualityHold,statuses:o.statuses as Record<string,string>};
  } else if (value.code.startsWith('ibge:')) {
    const o = value.official;
    if (value.source !== 'ibge' || !isObject(o) || value.code !== `ibge:${o.foodCode}:${o.preparationCode}`
      || !Number.isSafeInteger(o.foodCode) || !Number.isSafeInteger(o.preparationCode)
      || !text(o.preparation, 2000) || !text(o.reference, 2000) || !text(o.description, 4000)
      || !nutrient(o.sodium) || !nutrient(o.sodiumAdded)) throw new LibraryError('Referência anterior inválida.');
    food.source = 'ibge';
    food.official = { foodCode: o.foodCode as number, preparationCode: o.preparationCode as number,
      preparation: o.preparation, reference: o.reference, description: o.description,
      sodium: o.sodium as number | null, sodiumAdded: o.sodiumAdded as number | null };
  } else if (value.source !== undefined || value.official !== undefined) throw new LibraryError('Fonte do alimento inválida.');
  return food;
}

export function parseAction(value: unknown): LibraryAction {
  if (!isObject(value)) throw new LibraryError('Alteração inválida.');
  if (value.type === 'record') return { type: 'record', food: parseFood(value.food) };
  if (value.type === 'clearComparison') return { type: 'clearComparison' };
  if (['save', 'unsave', 'compare'].includes(String(value.type)) && typeof value.code === 'string' && codePattern.test(value.code)) {
    const food = value.food === undefined ? undefined : parseFood(value.food);
    if (food && food.code !== value.code) throw new LibraryError('Código do alimento inválido.');
    return { type: value.type as 'save' | 'unsave' | 'compare', code: value.code, ...(food ? { food } : {}) };
  }
  throw new LibraryError('Alteração inválida.');
}

export function parseOperation(value: unknown): LibraryOperation {
  if (!isObject(value) || typeof value.id !== 'string' || !/^[a-zA-Z0-9_-]{16,100}$/.test(value.id)) throw new LibraryError('Identificador da alteração inválido.');
  return { id: value.id, action: parseAction(value.action) };
}

export function parseLibrary(value: unknown): Library {
  if (!isObject(value) || !isObject(value.foods)) throw new LibraryError('Biblioteca inválida.');
  const result = emptyLibrary();
  for (const [key, limit] of [['saved', 100], ['history', 40], ['comparison', 2]] as const) {
    const codes = value[key];
    if (!Array.isArray(codes) || codes.length > limit || new Set(codes).size !== codes.length || !codes.every((code) => typeof code === 'string' && codePattern.test(code))) throw new LibraryError('Lista de alimentos inválida.');
    result[key] = codes as string[];
  }
  for (const code of new Set([...result.saved, ...result.history, ...result.comparison])) {
    const food = parseFood(value.foods[code]);
    if (food.code !== code) throw new LibraryError('Código do alimento inválido.');
    result.foods[code] = food;
  }
  return result;
}

export function applyLibraryAction(state: Library, action: LibraryAction): Library {
  const next = { ...state, foods: { ...state.foods } };
  if (action.type === 'record') {
    next.foods[action.food.code] = action.food;
    next.history = [action.food.code, ...state.history.filter((code) => code !== action.food.code)].slice(0, 40);
  } else if (action.type === 'clearComparison') next.comparison = [];
  else if (action.type === 'unsave') next.saved = state.saved.filter((code) => code !== action.code);
  else {
    if (action.food) next.foods[action.code] = action.food;
    if (!next.foods[action.code]) throw new LibraryError('Consulte este alimento antes de salvar ou comparar.');
    if (action.type === 'save' && !state.saved.includes(action.code)) {
      if (state.saved.length >= 100) throw new LibraryError('Você chegou ao limite de cem favoritos. Retire um favorito para salvar outro.');
      next.saved = [action.code, ...state.saved];
    }
    if (action.type === 'compare' && !state.comparison.includes(action.code)) next.comparison = [...state.comparison.slice(-1), action.code];
  }
  const kept = new Set([...next.saved, ...next.history, ...next.comparison]);
  next.foods = Object.fromEntries(Object.entries(next.foods).filter(([code]) => kept.has(code)));
  return next;
}
