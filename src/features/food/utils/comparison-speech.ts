import type { Food } from '../types/food';
import { portionSpeech } from './portion';
export function comparisonSpeech(a: Food, b: Food): string {
  if (a.base !== b.base) return 'Medidas diferentes: um rótulo usa gramas e outro mililitros. Escolha a mesma unidade antes de comparar.';
  const sameCategory = Boolean(a.category && b.categories.includes(a.category) || b.category && a.categories.includes(b.category));
  return `Comparação por 100 ${a.base === 'ml' ? 'mililitros' : 'gramas'}. Produto A. ${portionSpeech(a, 100)} Produto B. ${portionSpeech(b, 100)} ${sameCategory ? '' : 'Categorias diferentes ou ausentes. Estes números não confirmam uma substituição equivalente. '}${a.source !== b.source ? 'Fontes diferentes: uma referência genérica da TBCA não representa uma marca específica. ' : ''}Nutri-Score A: ${a.grade?.toUpperCase() ?? 'não informado'}. Nutri-Score B: ${b.grade?.toUpperCase() ?? 'não informado'}. Menos calorias ou um nutriente isolado não definem a opção mais saudável. Confira ingredientes, preparo e alérgenos.`;
}
