import { Text, View, ScrollView } from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from 'heroui-native';
import { Pressable } from '@/components/pressable';
import { Brand } from '@/components/brand';
import { FoodSignature } from '@/components/food-signature';
import { GridBackground } from '@/components/grid-background';
import { ActionBoard } from '@/components/action-board';
import { Card } from '@/components/card';
import { Section } from '@/components/section';
import { ListRow } from '@/components/list-row';
import { FoodBoard } from '@/features/food/components/food-board';
import { FoodRow } from '@/features/food/components/food-row';
import { useFoodStore } from '@/features/food/store/food-store';

export default function ReadScreen() {
  const history = useFoodStore((s) => s.history);
  const saved = useFoodStore((s) => s.saved);
  const foods = useFoodStore((s) => s.foods);
  const accent = useThemeColor('accent');
  const favorites = saved.filter((code) => Boolean(foods[code])).slice(0, 6);
  const recent = history.filter((code) => Boolean(foods[code])).slice(0, 3);
  return <View className="flex-1 bg-background">
    <GridBackground />
    <ScrollView contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6 web:mx-auto web:w-full web:max-w-2xl">
      <View className="flex-row items-center justify-between gap-3">
        <Brand />
        <Pressable accessibilityRole="button" accessibilityLabel="Abrir meu perfil" className="size-12 items-center justify-center rounded-full border border-border bg-surface/80" onPress={() => router.push('/profile')}><Ionicons name="person-outline" size={22} color={accent} /></Pressable>
      </View>
      <View className="gap-2 py-2"><Text className="text-3xl font-bold tracking-tight text-foreground">Entenda o que vai{ '\n' }à sua mesa.</Text><Text className="text-base leading-relaxed text-muted">Leia rótulos, descubra os nutrientes e compare suas opções.</Text></View>
      <View className="gap-3">
        <ActionBoard prominent title="Ler um rótulo" subtitle="Aponte a câmera para o código de barras." icon="barcode-outline" onPress={() => router.push('/scanner')} />
        <View className="flex-row gap-3">
          <ActionBoard title="Buscar alimento" subtitle="Explore alimentos e preparos." icon="search-outline" onPress={() => router.push('/search')} />
          <ActionBoard title="Alternativas" subtitle="Encontre outras opções." icon="swap-horizontal-outline" onPress={() => router.push('/compare')} />
        </View>
        <Link href={{ pathname: '/search', params: { mode: 'barcode' } }} className="min-h-12 py-3 text-center text-sm font-semibold text-accent">Prefere digitar o código de barras?</Link>
      </View>
      <Section title="Seus favoritos">
        {favorites.length ? <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3">
            {favorites.map((code) => <FoodBoard key={code} food={foods[code]} onPress={() => router.push({ pathname: '/product', params: { code } })} />)}
          </ScrollView>
          <Link href="/saved" className="min-h-12 py-3 text-sm font-semibold text-accent">Ver todos os favoritos</Link>
          {favorites.some((code) => foods[code].source !== 'tbca') ? <Text className="text-xs leading-relaxed text-muted">Fotos, quando disponíveis: contribuidores do Open Food Facts · CC BY-SA. Consulte os créditos em Fontes e dados.</Text> : null}
        </> : <Card glass><Ionicons name="bookmark-outline" size={26} color={accent} /><Text className="text-base font-semibold text-foreground">Suas escolhas ficam aqui.</Text><Text className="text-sm leading-relaxed text-muted">Salve um alimento durante a consulta para encontrá-lo facilmente depois.</Text><Link href="/search" className="min-h-12 py-3 text-sm font-semibold text-accent">Buscar meu primeiro alimento</Link></Card>}
      </Section>
      <FoodSignature />

      <Section title="Consultados recentemente">
        {recent.length ? <Card list>{recent.map((code) => <FoodRow key={code} food={foods[code]} onPress={() => router.push({ pathname: '/product', params: { code } })} />)}</Card> : <Card glass><Text className="text-sm leading-relaxed text-muted">Os alimentos que você consultar aparecerão aqui.</Text></Card>}
      </Section>
      <Card list>
        <ListRow title="Conheça a base TBCA" subtitle="5.828 fichas de alimentos e preparos · consulta offline" left={<Ionicons name="library-outline" size={24} color={accent} />} onPress={() => router.push('/search')} />
        <ListRow title="Assistente com IA" subtitle="Explicações quando o serviço estiver configurado" left={<Ionicons name="chatbubble-ellipses-outline" size={24} color={accent} />} onPress={() => router.push('/assistant')} />
        <ListRow title="Fontes e dados" subtitle="Entenda de onde vêm as informações" left={<Ionicons name="information-circle-outline" size={24} color={accent} />} onPress={() => router.push('/about')} />
      </Card>
      <Text className="text-xs leading-relaxed text-muted">Menos calorias não significa mais saudável. Compare a mesma quantidade e confira os alérgenos na embalagem.</Text>
    </ScrollView>
  </View>;
}
