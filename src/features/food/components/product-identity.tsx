import { Text, View } from 'react-native';
import { Card } from '@/components/card';
import type { Food } from '../types/food';
import { ProductArtwork } from './product-artwork';

export function ProductIdentity({ food, label }: { food: Food; label?: string }) {
  return <Card glass>
    <View className="flex-row items-start gap-4">
      <ProductArtwork key={food.code} food={food} />
      <View className="flex-1 gap-2">
        {label ? <Text className="text-xs font-semibold uppercase tracking-wide text-accent">{label}</Text> : null}
        <Text accessibilityRole="header" className="text-xl font-bold tracking-tight text-foreground">{food.name}</Text>
        <Text className="text-sm leading-relaxed text-muted">{food.source === 'tbca' ? food.brand : food.source ? 'Referência anterior · consulte novamente na TBCA' : food.brand || 'Marca não informada'}{food.quantity ? ` · ${food.quantity}` : ''}</Text>
        {food.source !== 'tbca' ? <Text selectable className="text-xs text-muted">{food.code}</Text> : null}
      </View>
    </View>
  </Card>;
}
