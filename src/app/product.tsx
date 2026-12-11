import { Linking, ScrollView, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Button, Skeleton } from 'heroui-native';
import { pressHaptic } from '@/components/pressable';
import { Card } from '@/components/card';
import { Section } from '@/components/section';
import { Nutrition } from '@/features/food/components/nutrition';
import { ProductIdentity } from '@/features/food/components/product-identity';
import { ReadingControls } from '@/features/food/components/reading-controls';
import { portionSpeech } from '@/features/food/utils/portion';
import { useLabelScreen } from '@/features/food/hooks/use-label-screen';
import { FoodNotFoundError, formatNutrient } from '@/features/food/utils/food-api';

export default function ProductScreen() {
  const { food, query, saved, toggleSaved } = useLabelScreen();
  const official = food?.source === 'tbca';
  return <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6 web:mx-auto web:w-full web:max-w-2xl">
    <Link href="/" replace className="min-h-12 py-3 self-start text-base font-semibold text-accent">‹ Voltar ao início</Link>
    {!food && query.isPending ? <View className="gap-4"><Text className="text-3xl font-bold text-foreground">Consultando dados…</Text><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-40 rounded-2xl" /></View> : null}
    {query.isError ? <Card><Text className="text-2xl font-bold text-foreground">{food ? 'Exibindo dados salvos' : query.error instanceof FoodNotFoundError ? 'Produto ainda não cadastrado' : 'Não conseguimos consultar'}</Text><Text className="text-base leading-relaxed text-muted">{food ? 'A atualização online não foi concluída. Os dados abaixo são da última consulta salva. ' : ''}{query.error.message}</Text><Button onPress={() => { pressHaptic(); void query.refetch(); }}>Tentar novamente</Button><Button variant="outline" onPress={() => { pressHaptic(); router.push({ pathname: '/search', params: { mode: 'barcode' } }); }}>Digitar outro código</Button><Button variant="outline" onPress={() => { pressHaptic(); router.push('/search'); }}>Buscar alimento pelo nome</Button><Text className="text-xs leading-relaxed text-muted">Uma referência genérica não substitui os dados desta embalagem.</Text></Card> : null}
    {food ? <>
      {food.source === 'ibge' ? <Text className="text-sm text-warning">Referência anterior preservada nos seus salvos. Busque o alimento pelo nome na TBCA para usar a nova base.</Text> : null}
      <ProductIdentity food={food} label={official ? 'Referência · TBCA' : food.source ? 'Referência anterior' : 'Rótulo · Open Food Facts'} />
      <Card>
        <View className="flex-row items-center justify-between gap-4">
          <View className="gap-1"><Text className="text-xs font-semibold uppercase tracking-wide text-muted">Energia</Text><Text className="text-2xl font-bold tabular-nums tracking-tight text-foreground">{food.kcal === null ? 'Não informada' : `${formatNutrient(food.kcal)} kcal`}</Text><Text className="text-sm text-muted">por 100 {food.base}</Text></View>
          {!official ? <View className="items-center gap-2"><View className="size-10 items-center justify-center rounded-xl bg-surface-secondary"><Text className="text-xl font-bold text-accent">{food.grade?.toUpperCase() ?? '—'}</Text></View><Text className="text-xs text-muted">Nutri-Score</Text></View> : null}
        </View>
        <Text className="text-xs leading-relaxed text-muted">{official ? 'Valor da preparação descrita pela TBCA. Não é uma medição de uma marca ou embalagem específica.' : 'Energia e Nutri-Score são informações diferentes. A nota é informada pela fonte; não é uma avaliação individual de saúde.'}</Text>
      </Card>
      <View className="flex-row gap-3"><Button className="flex-1" onPress={() => { pressHaptic(); router.push({ pathname: '/compare', params: { code: food.code } }); }}>Alternativas</Button><Button className="flex-1" variant={saved ? 'secondary' : 'outline'} onPress={() => { pressHaptic(); toggleSaved(); }}>{saved ? 'Salvo' : 'Salvar'}</Button></View>
      <Section title={`Nutrientes por 100 ${food.base}`}>{food.official?.qualityHold ? <Text accessibilityRole="alert" className="text-sm text-warning">Valores desta ficha em revisão. Ela não participa das sugestões.</Text> : null}<Nutrition food={food} /><Text className="text-xs leading-relaxed text-muted">{official ? 'Não informado não significa zero. Sódio está em mg e açúcar adicionado em g. A coleta não informa açúcares totais.' : 'Não informado indica dado ausente, não zero. Confira os valores e alérgenos na embalagem.'}</Text></Section>
      <ReadingControls text={portionSpeech(food, 100)} label="Ouvir informações" />
      {official && food.official ? <Section title="Preparo e origem"><Card><Text className="text-sm font-semibold text-foreground">Ficha {food.official.foodCode}</Text><Text selectable className="text-sm leading-relaxed text-muted">{food.official.description}</Text><Button variant="ghost" onPress={() => { const url=food.official?.reference; if(url?.startsWith('https://www.tbca.net.br/base-dados/')) void Linking.openURL(url); }}>Abrir ficha na TBCA</Button></Card><Text className="text-xs leading-relaxed text-muted">A receita da referência pode incluir óleo, sal ou outros ingredientes. Confira a descrição completa do preparo.</Text></Section> : null}
      {!official ? <Text className="text-xs leading-relaxed text-muted">Fotos: contribuidores do Open Food Facts · CC BY-SA. Créditos em Fontes e dados.</Text> : null}
      {!official ? <Button variant="outline" onPress={() => { pressHaptic(); router.push('/search'); }}>Consultar a TBCA</Button> : null}
      <Text className="text-xs leading-relaxed text-muted">{official ? 'Fonte: TBCA, Tabela Brasileira de Composição de Alimentos. Referência genérica, sem Nutri-Score e sem endosso do órgão às sugestões do app.' : `Consultado em ${new Date(food.fetchedAt).toLocaleDateString('pt-BR')}. Fonte: Open Food Facts (ODbL), base colaborativa. Dados podem estar incompletos ou desatualizados.`} As sugestões não consideram alergias ou condições de saúde. Para orientação individual, procure um nutricionista.</Text>
    </> : null}
  </ScrollView>;
}
