import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { router } from 'expo-router';
import { Button, Input, Skeleton } from 'heroui-native';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Segmented } from '@/components/segmented';
import { Card } from '@/components/card';
import { FoodRow } from '@/features/food/components/food-row';
import { useSearchScreen } from '@/features/food/hooks/use-search-screen';
import { officialFoodCount } from '@/features/food/utils/official-foods';

export default function SearchScreen() {
  const { manual, source, changeSource, draft, setDraft, submitted, validation, query, results, submit, openFood } = useSearchScreen();
  const official = !manual && source === 'tbca';
  return <KeyboardAwareScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6 web:mx-auto web:w-full web:max-w-2xl" keyboardShouldPersistTaps="handled">
    <Pressable className="min-h-12 justify-center self-start" onPress={() => router.back()}><Text className="text-base font-semibold text-accent">‹ Voltar</Text></Pressable>
    <View className="gap-2"><Text className="text-3xl font-bold tracking-tight text-foreground">{manual ? 'Digite as barras' : 'Encontre o alimento'}</Text><Text className="text-base leading-relaxed text-muted">{manual ? 'Use os números impressos abaixo do código na embalagem.' : 'Escolha a fonte e busque pelo nome.'}</Text></View>
    {!manual ? <Segmented values={['tbca', 'labels']} labels={['Tabela TBCA', 'Rótulos de marcas']} value={source} onChange={changeSource} /> : null}
    <View className="gap-3">
      <Input accessibilityLabel={manual ? 'Código de barras' : 'Nome do alimento'} placeholder={manual ? 'Ex.: 3017620422003' : official ? 'Ex.: arroz integral, feijão, leite' : 'Ex.: iogurte natural'} value={draft} onChangeText={setDraft} keyboardType={manual ? 'number-pad' : 'default'} returnKeyType="search" autoCapitalize="none" autoCorrect={false} className="leading-none" onSubmitEditing={submit} />
      {validation ? <Text className="text-sm text-danger">{validation}</Text> : null}
      <Button onPress={() => { pressHaptic(); submit(); }}>{manual ? 'Consultar código' : official ? 'Buscar na TBCA' : 'Buscar rótulos'}</Button>
    </View>
    {!manual ? <View className="gap-4">
      {!official && query.isFetching ? <><Text className="text-sm text-muted">Buscando rótulos…</Text><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-24 rounded-2xl" /></> : null}
      {!official && query.isError ? <Card><Text className="text-base font-semibold text-foreground">A consulta não terminou</Text><Text className="text-sm leading-relaxed text-muted">{query.error.message}</Text><Button variant="outline" onPress={() => { pressHaptic(); void query.refetch(); }}>Tentar novamente</Button></Card> : null}
      {submitted && results?.length === 0 ? <Text className="text-base leading-relaxed text-muted">Nenhum alimento encontrado. Tente um nome mais curto ou outro preparo.</Text> : null}
      {results?.length ? <><Text className="text-sm text-muted">{official ? `Até 40 resultados entre ${officialFoodCount.toLocaleString('pt-BR')} fichas da coleta TBCA` : 'Resultados encontrados'}</Text><Card list>{results.map((food) => <FoodRow key={food.code} food={food} onPress={() => openFood(food)} />)}</Card></> : null}
    </View> : null}
    <Text className="text-xs leading-relaxed text-muted">{official ? 'Fonte: TBCA. Valores por 100 g, inclusive para líquidos. A busca usa a coleta incluída no app e funciona sem internet. Confira a descrição do alimento e do preparo.' : 'Fonte: Open Food Facts, base colaborativa internacional. Os dados podem estar incompletos; confira a embalagem. A consulta de marcas precisa de internet.'}</Text>
  </KeyboardAwareScrollView>;
}
