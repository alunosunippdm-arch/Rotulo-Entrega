import { useState } from 'react';
import { router } from 'expo-router';
import type { Food, OfficialCriterion } from '../types/food';
import { findOfficialAlternatives, getOfficialFood, preferredOfficialCriterion } from '../utils/official-foods';
import { useFoodStore } from '../store/food-store';

export function useOfficialAlternatives(food: Food) {
  const referenceFood = getOfficialFood(food.code) ?? food;
  const [criterion, setCriterion] = useState<OfficialCriterion>(() => preferredOfficialCriterion(referenceFood));
  const candidates = findOfficialAlternatives(referenceFood, criterion);
  function changeCriterion(value: string) {
    if (value === 'fiber' || value === 'kcal' || value === 'saturated') setCriterion(value);
  }
  function openFood(candidate: Food) {
    useFoodStore.getState().record(candidate);
    router.push({ pathname: '/product', params: { code: candidate.code } });
  }
  return { criterion, changeCriterion, candidates, openFood, referenceFood };
}
