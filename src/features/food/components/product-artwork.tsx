import { useState } from 'react';
import { FoodPhotoColors } from '@/constants/theme';
import { Image, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Pressable } from '@/components/pressable';
import type { Food } from '../types/food';
import { fetchDisplayPhoto, usablePhotoSize } from '../utils/display-photo';
import { localFoodPhoto } from '../utils/food-photo-catalog';
import { foodPhotoAssets } from '../utils/food-photo-assets';
import { FoodIllustration } from './food-illustration';
import { FoodPhotoCredits } from './food-photo-credits';

export function ProductArtwork({ food }: { food: Food }) {
  const [illustratedCode, setIllustratedCode] = useState<string | null>(null);
  const [failedURL, setFailedURL] = useState<string | null>(null);
  const [failedLocalID, setFailedLocalID] = useState<string | null>(null);
  const local = localFoodPhoto(food);
  const localAsset = local && local.id !== failedLocalID ? foodPhotoAssets[local.id] : undefined;
  const photo = useQuery({ queryKey: ['display-photo-v1', food.code], queryFn: ({ signal }) => fetchDisplayPhoto(food.code, signal), enabled: food.source === undefined, staleTime: 86400000, retry: false, refetchOnWindowFocus: false });
  const image = food.source === undefined && photo.data && photo.data !== failedURL && illustratedCode !== food.code ? photo.data : null;
  const hasPhoto = Boolean(localAsset || image);

  return <View className="w-28 gap-1">
    <View
      accessible={!hasPhoto}
      accessibilityRole="image"
      accessibilityLabel={hasPhoto ? undefined : `Ilustração genérica para ${food.name}. Não é fotografia.`}
      style={localAsset ? { backgroundColor: FoodPhotoColors.background } : undefined}
      className="size-28 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-surface-secondary/60 p-3"
    >
      {localAsset && local ? <Image source={localAsset} className="h-full w-full" resizeMode="contain" accessibilityLabel={`Foto ilustrativa: ${local.label}. Não representa o preparo exato.`} onError={() => setFailedLocalID(local.id)} />
        : image ? <Image source={{ uri: image }} className="h-full w-full" resizeMode="contain" accessibilityLabel={`Foto cadastrada de ${food.name}`} onError={() => setFailedURL(image)} onLoad={({ nativeEvent }) => { if (!usablePhotoSize(nativeEvent.source.width, nativeEvent.source.height)) setFailedURL(image); }} />
          : <FoodIllustration food={food} />}
    </View>
    {localAsset && local ? <FoodPhotoCredits photo={local} />
      : image ? <Pressable accessibilityRole="button" accessibilityLabel={`Usar ilustração genérica para ${food.name}`} className="min-h-11 items-center justify-center" onPress={() => setIllustratedCode(food.code)}><Text className="text-center text-xs text-accent">Usar ilustração</Text></Pressable>
        : <Text className="py-2 text-center text-xs text-muted">{photo.isPending && food.source === undefined ? 'Buscando foto…' : 'Imagem ilustrativa'}</Text>}
    {!image && illustratedCode === food.code && photo.data && photo.data !== failedURL ? <Pressable accessibilityRole="button" accessibilityLabel={`Ver foto cadastrada de ${food.name}`} className="min-h-11 items-center justify-center" onPress={() => setIllustratedCode(null)}><Text className="text-center text-xs text-accent">Ver foto</Text></Pressable> : null}
  </View>;
}
