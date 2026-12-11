import { useState } from 'react';
import { FoodPhotoColors } from '@/constants/theme';
import { Image, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import type { Food } from '../types/food';
import { fetchDisplayPhoto, usablePhotoSize } from '../utils/display-photo';
import { localFoodPhoto } from '../utils/food-photo-catalog';
import { foodPhotoAssets } from '../utils/food-photo-assets';
import { FoodIllustration } from './food-illustration';
import { FoodPhotoCredits } from './food-photo-credits';

export function ProductPhoto({ food }: { food: Food }) {
  const [failedURL, setFailedURL] = useState<string | null>(null);
  const [failedLocalID, setFailedLocalID] = useState<string | null>(null);
  const local = localFoodPhoto(food);
  const localAsset = local && local.id !== failedLocalID ? foodPhotoAssets[local.id] : undefined;
  const photo = useQuery({ queryKey: ['display-photo-v1', food.code], queryFn: ({ signal }) => fetchDisplayPhoto(food.code, signal), enabled: food.source === undefined, staleTime: 86400000, gcTime: 86400000, retry: false, refetchOnWindowFocus: false });
  const image = food.source === undefined && photo.data && photo.data !== failedURL ? photo.data : null;

  return <View style={localAsset ? { backgroundColor: FoodPhotoColors.background } : undefined} className="h-32 w-full items-center justify-center gap-2 overflow-hidden bg-surface-secondary/60 p-3">
    {localAsset && local ? <>
      <Image source={localAsset} style={{ flex: 1, width: '100%', minHeight: 0 }} resizeMode="contain" accessibilityLabel={`Foto ilustrativa: ${local.label}. Não representa o preparo exato.`} onError={() => setFailedLocalID(local.id)} />
      <FoodPhotoCredits photo={local} compact />
    </> : image ? <Image source={{ uri: image }} className="h-full w-full" resizeMode="contain" onError={() => setFailedURL(image)} accessibilityLabel={`Foto de ${food.name}, contribuidores do Open Food Facts`} onLoad={({ nativeEvent }) => { if (!usablePhotoSize(nativeEvent.source.width, nativeEvent.source.height)) setFailedURL(image); }} />
      : <View accessible accessibilityRole="image" accessibilityLabel={`Ilustração genérica para ${food.name}. Não é fotografia.`} className="items-center gap-1"><FoodIllustration food={food} size={64} /><Text className="text-xs text-muted">Imagem ilustrativa</Text></View>}
  </View>;
}
