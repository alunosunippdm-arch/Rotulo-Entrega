import { ProductIdentity } from '@/features/food/components/product-identity';
import { ReadingControls } from '@/features/food/components/reading-controls';
import { OfficialAlternatives } from '@/features/food/components/official-alternatives';
import { Alternatives } from '@/features/food/components/alternatives';
import { comparisonSpeech } from '@/features/food/utils/comparison-speech';
import { ScrollView, Text, View } from 'react-native';
import { AlternativesScreen } from '@/features/food/components/alternatives-screen';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { Button } from 'heroui-native';
import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Section } from '@/components/section';
import { pressHaptic } from '@/components/pressable';
import { useCompareScreen } from '@/features/food/hooks/use-compare-screen';
import { useFoodStore } from '@/features/food/store/food-store';
import { CompareNutrients } from '@/features/food/components/compare-nutrients';
import { formatNutrient } from '@/features/food/utils/food-api';

export default function CompareScreen() {
  const params = useLocalSearchParams<{ mode?: string; code?: string }>();
  const { a, b, codes, foods, history, sameBase, sameCategory, mixedSources, differentPreparation, official, difference, less, better, clear } = useCompareScreen();
  if (params.mode !== 'details') return <AlternativesScreen key={params.code} initialCode={params.code} />;
  return <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6 web:mx-auto web:w-full web:max-w-2xl">
    <Button variant="ghost" onPress={() => router.replace('/compare')}>‹ Voltar às alternativas</Button>
    <View className="gap-2"><Text className="text-3xl font-bold tracking-tight text-foreground">Lado a lado</Text><Text className="text-base leading-relaxed text-muted">Dois alimentos. A mesma medida.</Text></View>
    {a ? <ProductIdentity food={a} label="Produto A" /> : <Card><Text className="text-base text-muted">Primeiro alimento</Text><Button variant="outline" onPress={() => router.push('/search')}>Escolher alimento</Button></Card>}
    {a && !b ? <Section title="Sugestões para este alimento">{a.source === 'tbca' ? <OfficialAlternatives key={a.code} food={a} /> : <Alternatives key={a.code} food={a} />}</Section> : null}
    {b ? <ProductIdentity food={b} label="Produto B" /> : <Card><Text className="text-base text-muted">Quer escolher outra opção manualmente?</Text><Button variant="outline" onPress={() => router.push('/search')}>Escolher segundo alimento</Button></Card>}
    {a && b ? <>
      {!sameBase ? <Card><Text className="text-base font-semibold text-warning">Medidas diferentes</Text><Text className="text-sm leading-relaxed text-muted">Um rótulo usa 100 g e outro 100 ml. Escolha dois alimentos com a mesma base para uma comparação justa.</Text></Card> : <>
        {!sameCategory ? <Text className="text-sm leading-relaxed text-warning">As categorias não coincidem ou não estão informadas. Os números são comparáveis, mas não indicamos uma troca entre esses produtos.</Text> : null}
        {mixedSources ? <Text className="text-sm leading-relaxed text-warning">Fontes diferentes: uma referência genérica da TBCA não representa a composição exata de uma marca. Estes números não confirmam uma substituição equivalente.</Text> : null}
        {differentPreparation ? <Text className="text-sm leading-relaxed text-warning">Os códigos de preparo são diferentes. O modo de preparo pode explicar parte da diferença nutricional.</Text> : null}
        {official ? <Text className="text-sm leading-relaxed text-muted">Confira a receita de referência nos detalhes. Mesmo código de preparo não garante ingredientes idênticos. Sódio da tabela e de adição permanecem separados.</Text> : null}
        <CompareNutrients a={a} b={b} />
        <ReadingControls text={comparisonSpeech(a, b)} label="Ouvir comparação" />
        <Card><Text className="text-xs font-semibold uppercase tracking-wide text-accent">Menos calórico</Text><Text className="text-xl font-bold text-foreground">{difference === null ? 'Faltam dados de energia' : difference === 0 ? 'Mesma quantidade de calorias' : less?.name}</Text><Text className="text-sm leading-relaxed text-muted">{difference === null ? 'Um dos rótulos não informa calorias.' : `${formatNutrient(difference)} kcal de diferença por 100 ${a.base}. Menos calorias não significa melhor qualidade nutricional.`}</Text></Card>
        <Card><Text className="text-xs font-semibold uppercase tracking-wide text-accent">Perfil nutricional</Text><Text className="text-xl font-bold text-foreground">{better ? `${better.name} tem melhor Nutri-Score` : 'Sem vencedor confirmado'}</Text><Text className="text-sm leading-relaxed text-muted">{better ? `Nota ${better.grade?.toUpperCase()} na mesma categoria. O Nutri-Score considera o conjunto de nutrientes; não substitui suas necessidades individuais.` : official ? 'O TBCA não atribui Nutri-Score a esses registros. Compare fibras, gorduras e o preparo; nenhum nutriente isolado define a opção mais saudável.' : 'Pode haver empate, falta de Nutri-Score ou categorias diferentes. Considere os nutrientes e confira a embalagem.'}</Text></Card>
      </>}
      <Button variant="ghost" onPress={() => { pressHaptic(); clear(); }}>Limpar comparação</Button>
      <Card><Text className="text-xl font-semibold text-foreground">Compare com ajuda da IA</Text><Text className="text-sm leading-relaxed text-muted">Escolha um critério e entenda as diferenças com dados das fontes.</Text><Link href="/assistant" className="min-h-12 py-3 text-base font-semibold text-accent">Abrir assistente</Link></Card>
    </> : !a ? <View className="gap-4 border-y border-border py-6"><Text className="text-2xl font-bold text-foreground">Qual vai para o carrinho?</Text><Text className="text-base leading-relaxed text-muted">Abra um alimento e toque em “Comparar”. Faça o mesmo com outra opção para ver as diferenças.</Text><Button onPress={() => { pressHaptic(); router.push('/search'); }}>Escolher outro alimento</Button></View> : null}
    <Section title="Escolher dos recentes">
      {history.some((code) => !codes.includes(code)) ? <Card list>{history.filter((code) => !codes.includes(code)).slice(0, 8).map((code) => <ListRow key={code} title={foods[code]?.name ?? code} subtitle="Adicionar à comparação" onPress={() => useFoodStore.getState().compare(code)} />)}</Card> : <Text className="text-sm leading-relaxed text-muted">Seus próximos rótulos aparecerão aqui para comparar de novo.</Text>}
    </Section>
    <Text className="text-xs leading-relaxed text-muted">Não informado indica dado ausente. Fotos: contribuidores do Open Food Facts · CC BY-SA; imagens ilustrativas são genéricas. A fonte aparece sob cada alimento: TBCA para referências genéricas; Open Food Facts para rótulos de marcas. Confirme os dados da embalagem.</Text>
  </ScrollView>;
}
