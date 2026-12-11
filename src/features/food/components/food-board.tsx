import { Text, View } from 'react-native';
import { Pressable } from '@/components/pressable';
import type { Food } from '../types/food';
import { ProductPhoto } from './product-photo';

export function FoodBoard({ food, onPress }: { food: Food; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${food.name}`} onPress={onPress} className="w-44 overflow-hidden rounded-3xl border border-border/70 bg-surface/80">
    <ProductPhoto food={food} />
    <View className="gap-1 p-4"><Text className="text-base font-semibold text-foreground" numberOfLines={2}>{food.name}</Text><Text className="text-xs text-muted" numberOfLines={1}>{food.source === 'tbca' ? 'Alimento e preparo' : food.source ? 'Referência anterior' : food.brand || 'Marca não informada'}</Text></View>
  </Pressable>;
}
