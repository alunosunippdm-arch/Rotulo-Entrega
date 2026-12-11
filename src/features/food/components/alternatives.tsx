import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Skeleton } from 'heroui-native';
import { Card } from '@/components/card';
import { Segmented } from '@/components/segmented';
import { pressHaptic } from '@/components/pressable';
import type { Food } from '../types/food';
import { ProductArtwork } from './product-artwork';
import { ReadingControls } from './reading-controls';
import { useAlternatives } from '../hooks/use-alternatives';
import { useFoodStore } from '../store/food-store';
import { alternativeBlockReason, alternativeExplanation, alternativeCaution, alternativeSpeech, type AlternativeMetric } from '../utils/alternative-rules';

export function Alternatives({ food }: { food: Food }) {
  const [metric, setMetric] = useState<AlternativeMetric>(food.sugars !== null ? 'sugars' : food.saturated !== null ? 'saturated' : 'fiber');
  const query = useAlternatives(food, metric);
  const blocked = alternativeBlockReason(food, metric);
  const empty = 'Não encontramos uma alternativa confirmada entre os produtos retornados. Pode haver dados incompletos ou nenhuma melhora neste critério. Isso não significa que não exista uma opção no mercado.';
  return <View className="gap-4">
    <Text className="text-sm leading-relaxed text-muted">O que você quer priorizar?</Text>
    <Segmented<AlternativeMetric> values={['sugars', 'saturated', 'fiber']} labels={['Menos açúcar', 'Menos saturadas', 'Mais fibras']} value={metric} onChange={setMetric} />
    {blocked ? <Card glass><Text className="text-base font-semibold text-foreground">Dados insuficientes neste critério</Text><Text className="text-sm leading-relaxed text-muted">{blocked}</Text><ReadingControls text={blocked} label="Ouvir aviso" /></Card> : query.isPending ? <View className="gap-3"><Skeleton className="h-20 rounded-2xl" /><Text accessibilityLiveRegion="polite" className="text-sm text-muted">Buscando alternativas…</Text></View> : query.isError && !query.data ? <Card glass><Text accessibilityRole="alert" className="text-sm text-danger">{query.error.message}</Text><ReadingControls text={query.error.message} label="Ouvir aviso" /><Button variant="secondary" onPress={() => void query.refetch()}>Tentar novamente</Button></Card> : !query.data?.length ? <Card glass><Text className="text-base font-semibold text-foreground">Sem alternativa confirmada nesta busca</Text><Text className="text-sm leading-relaxed text-muted">{empty}</Text><ReadingControls text={empty} label="Ouvir resultado" /><Button variant="outline" onPress={() => router.push('/search')}>Buscar outro produto</Button></Card> : <>
      {query.data.slice(0, 3).map((item) => <Card key={item.code} glass>
          <View className="flex-row items-start gap-4">
            <ProductArtwork key={item.code} food={item} />
            <View className="flex-1 gap-2"><Text accessibilityRole="header" className="text-lg font-semibold text-foreground">{item.name}</Text><Text className="text-sm text-muted">{item.brand || 'Marca não informada'}</Text></View>
          </View>
          <Text className="text-base font-semibold leading-relaxed text-accent">{alternativeExplanation(food, item, metric)}</Text>
          <Text className="text-sm leading-relaxed text-muted">{alternativeCaution(food, item)}</Text>
          <ReadingControls text={alternativeSpeech(food, item, metric)} context={item.name} />
          <Button variant="outline" onPress={() => {
            pressHaptic(); const store = useFoodStore.getState();
            store.record(food); store.record(item); store.clearComparison(); store.compare(food.code); store.compare(item.code); router.push({ pathname: '/compare', params: { mode: 'details' } });
          }}>Ver diferenças</Button>
          <Button variant="ghost" onPress={() => { const store = useFoodStore.getState(); store.record(item); store.save(item.code); }}>Salvar alternativa</Button>
      </Card>)}
      <Text className="text-xs leading-relaxed text-muted">Fonte: Open Food Facts. Mesma categoria e unidade, com melhora confirmada no critério. Dados ausentes não são zero. Disponibilidade nas lojas não confirmada.</Text>
      <Text className="text-xs leading-relaxed text-muted">Fotos: contribuidores do Open Food Facts · CC BY-SA. Ilustrações genéricas não representam uma embalagem específica.</Text>
    </>}
  </View>;
}
