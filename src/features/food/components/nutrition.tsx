import { Text, View } from 'react-native';
import { Card } from '@/components/card';
import type { Food } from '../types/food';
import { missingNutrientLabel, referenceNutrientKeys } from '../utils/nutrient-display';
import { formatNutrient } from '../utils/food-api';

export function Nutrition({ food }: { food: Food }) {
  const rows = [
    { label: 'Açúcares totais', value: food.sugars, unit: 'g' },
    { label: 'Gorduras saturadas', value: food.saturated, unit: 'g' },
    ...food.source === 'tbca' ? [
      { label: 'Sódio', value: food.official?.sodium ?? null, unit: 'mg' },
      { label: 'Açúcar adicionado', value: food.official?.addedSugar ?? null, unit: 'g' },
    ] : [{ label: 'Sal', value: food.salt, unit: 'g' }],
    { label: 'Proteínas', value: food.protein, unit: 'g' },
    { label: 'Fibras', value: food.fiber, unit: 'g' },
  ];
  return <Card list>{rows.map((row) => <View key={row.label} className="flex-row justify-between gap-4 py-4"><Text className="flex-1 text-base text-foreground">{row.label}</Text><Text className="text-base font-semibold tabular-nums text-foreground">{row.value === null ? missingNutrientLabel(food.official?.statuses?.[referenceNutrientKeys[row.label]]) : `${formatNutrient(row.value)} ${row.unit}`}</Text></View>)}</Card>;
}
