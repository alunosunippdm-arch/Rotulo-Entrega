import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from 'heroui-native';
import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Section } from '@/components/section';
import { pressHaptic } from '@/components/pressable';
import { FoodRow } from '@/features/food/components/food-row';
import { useFoodStore } from '@/features/food/store/food-store';

export default function SavedScreen() {
  const saved = useFoodStore((s) => s.saved);
  const foods = useFoodStore((s) => s.foods);
  const history = useFoodStore((s) => s.history);
  return <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6 web:mx-auto web:w-full web:max-w-2xl">
    <View className="gap-2"><Text className="text-3xl font-bold text-foreground">Suas escolhas</Text><Text className="text-base leading-relaxed text-muted">Boas descobertas merecem ser lembradas.</Text></View>
    <Section title="Salvos">
      {saved.length ? <Card list>{saved.map((code) => foods[code] ? <FoodRow key={code} food={foods[code]} onPress={() => router.push({ pathname: '/product', params: { code } })} /> : null)}</Card> : <View className="gap-4 border-y border-border py-6"><Text className="text-2xl font-bold text-foreground">Sua próxima boa escolha fica aqui.</Text><Text className="text-base leading-relaxed text-muted">Toque em “Salvar” ao consultar um alimento. Você poderá rever os dados mesmo sem internet.</Text><Button onPress={() => { pressHaptic(); router.push('/search'); }}>Encontrar um alimento</Button></View>}
    </Section>
    <Section title="Consultas recentes">
      {history.length ? <Card list>{history.map((code) => foods[code] ? <FoodRow key={code} food={foods[code]} onPress={() => router.push({ pathname: '/product', params: { code } })} /> : null)}</Card> : <Text className="text-base leading-relaxed text-muted">Nenhuma consulta ainda. Busque um alimento da TBCA ou leia uma embalagem na aba Ler.</Text>}
    </Section>
    <Card list><ListRow title="Como comparamos" subtitle="Nutri-Score, fontes e cuidados" onPress={() => router.push('/about')} /></Card>
    <Text className="text-xs leading-relaxed text-muted">Seus alimentos são vinculados à sua conta. Consulte o estado da sincronização na aba Perfil.</Text>
  </ScrollView>;
}
