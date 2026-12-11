import { useQuery } from '@tanstack/react-query';
import type { Food } from '../types/food';
import { foodQueries } from '../queries/food-queries';
import { alternativeBlockReason, type AlternativeMetric } from '../utils/alternative-rules';

export function useAlternatives(food: Food, metric: AlternativeMetric = 'sugars') {
  return useQuery({ ...foodQueries.alternatives(food, metric), enabled: !alternativeBlockReason(food, metric) });
}
