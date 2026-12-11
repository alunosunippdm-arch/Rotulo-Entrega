import { Text, View } from 'react-native';
import { Card } from '@/components/card';
import type { Food } from '../types/food';
import { formatNutrient } from '../utils/food-api';

export function CompareNutrients({ a, b }: { a: Food; b: Food }) {
  const rows = [
    { label: 'Calorias (kcal)', a: a.kcal, b: b.kcal },
    { label: 'Açúcares (g)', a: a.sugars, b: b.sugars },
    { label: 'Saturadas (g)', a: a.saturated, b: b.saturated },
    ...(a.source === 'tbca' && b.source === 'tbca' ? [
      { label: 'Sódio (mg)', a: a.official?.sodium ?? null, b: b.official?.sodium ?? null },
      { label: 'Açúcar adicionado (g)', a: a.official?.addedSugar ?? null, b: b.official?.addedSugar ?? null },
    ] : [{ label: 'Sal de rótulo (g)', a: a.salt, b: b.salt }]),
    { label: 'Proteínas (g)', a: a.protein, b: b.protein },
    { label: 'Fibras (g)', a: a.fiber, b: b.fiber },
  ];
  return <Card list>
    <View className="flex-row items-center gap-3 py-4"><Text className="flex-1 text-sm font-semibold text-muted">Por 100 {a.base}</Text><Text className="w-24 text-right text-sm font-bold text-accent">A</Text><Text className="w-24 text-right text-sm font-bold text-accent">B</Text></View>
    {rows.map((row) => <View key={row.label} className="flex-row items-center gap-3 py-4"><Text className="flex-1 text-sm text-foreground">{row.label}</Text><Text className="w-24 text-right text-sm font-semibold tabular-nums text-foreground">{formatNutrient(row.a)}</Text><Text className="w-24 text-right text-sm font-semibold tabular-nums text-foreground">{formatNutrient(row.b)}</Text></View>)}
    <View className="flex-row items-center gap-3 py-4"><Text className="flex-1 text-sm text-foreground">Nutri-Score</Text><Text className="w-24 text-right text-lg font-bold text-accent">{a.grade?.toUpperCase() ?? '—'}</Text><Text className="w-24 text-right text-lg font-bold text-accent">{b.grade?.toUpperCase() ?? '—'}</Text></View>
  </Card>;
}
