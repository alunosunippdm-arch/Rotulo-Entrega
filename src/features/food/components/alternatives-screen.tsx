import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from 'heroui-native';
import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { ProductIdentity } from './product-identity';
import { Alternatives } from './alternatives';
import { OfficialAlternatives } from './official-alternatives';
import { useFoodStore } from '../store/food-store';

export function AlternativesScreen({ initialCode }: { initialCode?: string }) {
  const foods = useFoodStore((s) => s.foods);
  const history = useFoodStore((s) => s.history);
  const comparison = useFoodStore((s) => s.comparison);
  const [chosen, setChosen] = useState(initialCode ?? '');
  const [choosing, setChoosing] = useState(false);
  const code = chosen || comparison[0] || history[0];
  const food = foods[code];
  const recent = history.filter((item) => item !== code && foods[item]).slice(0, 5);
  return <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6 web:mx-auto web:w-full web:max-w-2xl">
    <View className="gap-2"><Text accessibilityRole="header" className="text-3xl font-bold tracking-tight text-foreground">Encontre alternativas</Text><Text className="text-base leading-relaxed text-muted">Uma escolha por vez. Veja o que muda.</Text></View>
    {food ? <>
      <ProductIdentity food={food} label="Sua escolha" />
      <Button variant="ghost" onPress={() => setChoosing(!choosing)}>{choosing ? 'Fechar seleção' : 'Trocar alimento'}</Button>
      {choosing ? <Card>
        <Button variant="outline" onPress={() => router.push('/scanner')}>Ler outro rótulo</Button>
        <Button variant="outline" onPress={() => router.push('/search')}>Buscar alimento</Button>
        {recent.map((item) => <ListRow key={item} title={foods[item].name} subtitle="Usar como minha escolha" onPress={() => { setChosen(item); setChoosing(false); }} />)}
      </Card> : null}
      {food.source === 'tbca' ? <OfficialAlternatives key={food.code} food={food} /> : <Alternatives key={food.code} food={food} />}
    </> : <Card>
      <Text className="text-xl font-semibold text-foreground">Qual alimento você quer consultar?</Text>
      <Text className="text-sm leading-relaxed text-muted">Leia uma embalagem ou escolha um alimento para buscar alternativas.</Text>
      <Button onPress={() => router.push('/scanner')}>Ler um rótulo</Button>
      <Button variant="outline" onPress={() => router.push('/search')}>Buscar alimento</Button>
    </Card>}
    <Text className="text-xs leading-relaxed text-muted">As opções dependem dos dados disponíveis. Uma melhora em um nutriente não significa que o alimento seja melhor em todos os aspectos. Confira ingredientes e alérgenos na embalagem.</Text>
  </ScrollView>;
}
