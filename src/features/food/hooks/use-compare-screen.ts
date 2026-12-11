import { useFoodStore } from '../store/food-store';
import { confirmDelete } from '@/lib/confirm';

export function useCompareScreen() {
  const codes = useFoodStore((s) => s.comparison);
  const foods = useFoodStore((s) => s.foods);
  const history = useFoodStore((s) => s.history);
  const a = foods[codes[0] ?? ''];
  const b = foods[codes[1] ?? ''];
  const sameBase = Boolean(a && b && a.base === b.base);
  const category = a?.category;
  const sameCategory = Boolean(category && b?.categories.includes(category)) || Boolean(b?.category && a?.categories.includes(b.category));
  const mixedSources = Boolean(a && b && a.source !== b.source);
  const differentPreparation = Boolean(a?.official && b?.official && a.official.preparationCode !== b.official.preparationCode);
  const official = Boolean(a?.source === 'tbca' || b?.source === 'tbca');
  const comparable = sameBase && a?.kcal != null && b?.kcal != null;
  const difference = comparable && a && b ? Math.abs(a.kcal! - b.kcal!) : null;
  const less = comparable && a && b ? [a, b].sort((x, y) => x.kcal! - y.kcal!)[0] : null;
  const better = a?.grade && b?.grade && sameBase && sameCategory && a.grade !== b.grade ? [a, b].sort((x, y) => x.grade!.localeCompare(y.grade!))[0] : null;
  function clear() {
    confirmDelete({ title: 'Limpar comparação?', message: 'Os produtos continuam no histórico e nos salvos.', confirmLabel: 'Limpar', onConfirm: () => useFoodStore.getState().clearComparison() });
  }
  return { a, b, codes, foods, history, sameBase, sameCategory, mixedSources, differentPreparation, official, difference, less, better, clear };
}
