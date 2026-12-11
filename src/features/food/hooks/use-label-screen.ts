import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { foodQueries } from '../queries/food-queries';
import { useFoodStore } from '../store/food-store';
import { confirmDelete } from '@/lib/confirm';

export function useLabelScreen() {
  const params = useLocalSearchParams<{ code: string }>();
  const code = params.code ?? '';
  const cached = useFoodStore((s) => s.foods[code]);
  const saved = useFoodStore((s) => s.saved.includes(code));
  const selected = useFoodStore((s) => s.comparison.includes(code));
  const query = useQuery({ ...foodQueries.label(code), initialData: cached, initialDataUpdatedAt: cached ? Date.parse(cached.fetchedAt) : undefined });
  const food = query.data;
  const [showAlternatives, setShowAlternatives] = useState(false);
  useEffect(() => {
    if (query.data) useFoodStore.getState().record(query.data);
  }, [query.data]);
  function toggleSaved() {
    if (!saved) { useFoodStore.getState().save(code); return; }
    confirmDelete({ title: 'Remover dos salvos?', confirmLabel: 'Remover', onConfirm: () => useFoodStore.getState().unsave(code) });
  }
  function compare() {
    useFoodStore.getState().compare(code);
    router.dismissTo('/compare');
  }
  return { food, saved, selected, query, showAlternatives, setShowAlternatives, toggleSaved, compare };
}
