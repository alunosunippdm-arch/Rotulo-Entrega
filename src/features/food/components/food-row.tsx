import { Text, View } from 'react-native';
import { ListRow } from '@/components/list-row';
import type { Food } from '../types/food';
import { formatNutrient } from '../utils/food-api';

export function FoodRow({ food, onPress }: { food: Food; onPress: () => void }) {
  return (
    <ListRow title={food.name} subtitle={food.source === 'tbca' ? 'TBCA · referência por 100 g' : food.source ? 'Referência anterior · consulte na TBCA' : food.brand || 'Marca não informada'} onPress={onPress}
      left={food.grade ? <View className="size-8 items-center justify-center rounded-lg bg-surface-secondary"><Text className="text-sm font-bold text-accent">{food.grade.toUpperCase()}</Text></View> : undefined}
      right={<View className="items-end gap-1"><Text className="text-base font-bold tabular-nums text-foreground">{formatNutrient(food.kcal, 0)}</Text><Text className="text-xs text-muted">kcal/100 {food.base}</Text></View>}
    />
  );
}
