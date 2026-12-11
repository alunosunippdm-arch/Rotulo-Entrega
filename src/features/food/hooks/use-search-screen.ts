import { useState } from 'react';
import { Keyboard } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { foodQueries } from '../queries/food-queries';
import { useFoodStore } from '../store/food-store';
import { searchOfficialFoods } from '../utils/official-foods';
import type { Food } from '../types/food';

export function useSearchScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const manual = mode === 'barcode';
  const [source, setSource] = useState('tbca');
  const [draft, setDraft] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [validation, setValidation] = useState('');
  const query = useQuery({ ...foodQueries.search(submitted), enabled: !manual && source === 'labels' && submitted.length >= 2 });
  const results = source === 'tbca' ? searchOfficialFoods(submitted) : query.data;
  function changeSource(value: string) {
    setSource(value);
    setSubmitted('');
    setValidation('');
  }
  function submit() {
    Keyboard.dismiss();
    const value = draft.trim();
    if (manual || /^\d+$/.test(value)) {
      if (!/^\d{8,14}$/.test(value)) { setValidation('Use um código com 8 a 14 números, sem espaços.'); return; }
      setValidation('');
      router.push({ pathname: '/product', params: { code: value } });
      return;
    }
    if (value.length < 2) { setValidation('Digite pelo menos duas letras para buscar.'); return; }
    setValidation('');
    setSubmitted(value.replace(/["\\:()]/g, ' '));
  }
  function openFood(food: Food) {
    useFoodStore.getState().record(food);
    router.push({ pathname: '/product', params: { code: food.code } });
  }
  return { manual, source, changeSource, draft, setDraft, submitted, validation, query, results, submit, openFood };
}
