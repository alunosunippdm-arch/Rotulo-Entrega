import { alternativeCategory } from '../utils/alternative-rules';
import type { AlternativeMetric } from '../utils/alternative-rules';
import { queryOptions } from '@tanstack/react-query';
import type { Food } from '../types/food';
import { findAlternatives, lookupFood, searchFoods } from '../utils/food-api';

export const foodQueries = {
  label: (code: string) => queryOptions({ queryKey: ['food', 'label-detail-v2', code], queryFn: ({ signal }) => lookupFood(code, signal), staleTime: 900000, refetchOnWindowFocus: false, refetchOnReconnect: false, retry: false }),
  search: (query: string) => queryOptions({ queryKey: ['food', 'search', query], queryFn: ({ signal }) => searchFoods(query, signal), staleTime: 900000, refetchOnWindowFocus: false, refetchOnReconnect: false, retry: false }),
  alternatives: (food: Food, metric: AlternativeMetric = 'sugars') => queryOptions({ queryKey: ['food', 'alternatives-by-criterion-v2', metric, food.code, alternativeCategory(food), food.base, food.sugars, food.saturated, food.salt, food.protein, food.fiber], queryFn: ({ signal }) => findAlternatives(food, signal, metric), staleTime: 900000, refetchOnWindowFocus: false, refetchOnReconnect: false, retry: false }),
};
