import { Image, Text, View } from 'react-native';

export function Brand({ large = false }: { large?: boolean }) {
  return <View className={large ? 'items-center gap-3' : 'flex-1 flex-row items-center gap-3'}>
    <Image source={require('@/assets/images/icon.png')} accessibilityLabel="Rótulo: alimentos e embalagens" resizeMode="contain" className={large ? 'size-32 rounded-3xl' : 'size-14 rounded-2xl'} />
    {!large ? <View className="flex-1 gap-0.5"><Text className="text-xl font-bold tracking-tight text-foreground">Rótulo</Text><Text className="text-xs text-muted" numberOfLines={1}>Suas escolhas, mais conscientes.</Text></View> : null}
  </View>;
}
