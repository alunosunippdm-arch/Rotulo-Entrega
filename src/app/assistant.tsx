import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Button } from 'heroui-native';
import { Card } from '@/components/card';
import { useAuth } from '@/features/auth/auth-provider';
import { useFoodStore } from '@/features/food/store/food-store';
import { analyzeFoods, goalLabels, type Goal, type AIAnalysis } from '@/features/ai/ai-api';
import { formatNutrient } from '@/features/food/utils/food-api';

export default function AssistantScreen() {
  const auth = useAuth();
  const codes = useFoodStore((s) => s.comparison);
  const foods = useFoodStore((s) => s.foods);
  const a = foods[codes[0] ?? ''], b = foods[codes[1] ?? ''];
  const [goal, setGoal] = useState<Goal>('fiber');
  const [result, setResult] = useState<AIAnalysis | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const identity = `${codes.join('|')}|${goal}|${auth.session?.user.id ?? ''}`;
  const activeIdentity = useRef(identity);
  activeIdentity.current = identity;
  useEffect(() => {
    setResult(null); setError(''); setBusy(false); request.current?.abort();
    return () => request.current?.abort();
  }, [identity]);
  const valid = Boolean(a && b && a.base === b.base && a[goal] !== null && b[goal] !== null);
  async function analyze() {
    if (busy || !a || !b || !valid) return;
    setBusy(true); setError(''); setResult(null);
    const captured = identity;
    const controller = new AbortController(); request.current = controller;
    const timer = setTimeout(() => controller.abort(), 75000);
    try {
      const token = await auth.getAccessToken();
      const analysis = await analyzeFoods([a.code, b.code], goal, token, controller.signal);
      if (activeIdentity.current === captured && !controller.signal.aborted) setResult(analysis);
    } catch (e) {
      if (activeIdentity.current === captured) setError(controller.signal.aborted ? 'A consulta demorou além do esperado. Tente novamente.' : e instanceof Error ? e.message : 'Não foi possível conectar ao assistente.');
    } finally {
      clearTimeout(timer);
      if (activeIdentity.current === captured) setBusy(false);
    }
  }
  return <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6 web:mx-auto web:w-full web:max-w-2xl">
    <Link href="/compare" replace className="min-h-12 py-3 self-start text-base font-semibold text-accent">‹ Voltar à comparação</Link>
    <View className="gap-2"><Text className="text-xs font-semibold uppercase tracking-wide text-accent">Assistente com IA</Text><Text className="text-3xl font-bold text-foreground">Entenda suas opções</Text><Text className="text-base leading-relaxed text-muted">Compare os alimentos e veja uma sugestão conforme o critério que você escolher.</Text></View>
    {!auth.ready ? <Text className="text-base text-muted">Verificando sua conta…</Text> : !auth.session ? <Card>
      <Text className="text-xl font-semibold text-foreground">Entre para usar o assistente</Text>
      <Text className="text-base leading-relaxed text-muted">Use sua conta para consultar e comparar seus alimentos.</Text>
      <Link href="/login" className="min-h-12 py-3 text-base font-semibold text-accent">Entrar ou criar conta</Link>
    </Card> : <>
      <View className="gap-1"><Text className="text-sm text-muted">Conectado como {auth.session.user.email}</Text><Link href="/profile" className="min-h-11 py-2 text-sm font-semibold text-accent">Meu perfil</Link></View>
      <Card>{[a, b].map((food, index) => <View key={index} className="gap-1"><Text className="text-xs font-semibold uppercase text-accent">Alimento {index === 0 ? 'A' : 'B'}</Text><Text className="text-base text-foreground">{food?.name ?? 'Escolha um alimento na comparação'}</Text><Text className="text-xs text-muted">{food ? food.source === 'tbca' ? 'TBCA · referência genérica' : 'Open Food Facts · rótulo de marca' : ''}</Text></View>)}</Card>
      {!a || !b ? <Link href="/compare" className="min-h-12 py-3 text-base font-semibold text-accent">Selecionar dois alimentos</Link> : <>
        <View className="gap-3"><Text className="text-xl font-semibold text-foreground">O que você quer comparar?</Text>{(Object.keys(goalLabels) as Goal[]).map((value) => <Button key={value} variant={goal === value ? 'primary' : 'outline'} isDisabled={busy} onPress={() => setGoal(value)}>{goalLabels[value]}</Button>)}</View>
        {!valid ? <Text className="text-sm leading-relaxed text-warning">Escolha dois alimentos com a mesma medida e com o nutriente selecionado informado.</Text> : null}
        <Text className="text-xs leading-relaxed text-muted">Ao analisar, os códigos e o critério escolhido são enviados ao nosso servidor. Os dados nutricionais e o resultado da comparação são enviados ao Google Gemini para gerar a explicação. Os nomes dos alimentos e os códigos de barras não são enviados ao Gemini. Seu e-mail e sua senha não são enviados à IA.</Text>
        <Button isDisabled={busy || !valid} onPress={() => void analyze()}>{busy ? 'Consultando fontes e gerando análise…' : 'Comparar com IA'}</Button>
      </>}
      {error ? <Card><Text accessibilityRole="alert" className="text-base leading-relaxed text-danger">{error}</Text></Card> : null}
      {result ? <>
        <Card><Text className="text-xs font-semibold uppercase text-accent">Dados consultados no servidor</Text>{result.foods.map((food, index) => <View key={food.code} className="gap-1"><Text className="text-base font-semibold text-foreground">{index === 0 ? 'A' : 'B'} · {food.name}</Text><Text className="text-sm text-foreground">{goalLabels[result.goal]}: {formatNutrient(food[result.goal])} {result.unit} por 100 {food.base}</Text><Text selectable className="text-xs leading-relaxed text-muted">Fonte: {food.source} · {food.reference}</Text></View>)}<Text className="text-xs text-muted">Consultado em {new Date(result.generatedAt).toLocaleString('pt-BR')}</Text></Card>
        <Card><Text className="text-xl font-semibold text-foreground">Como os alimentos se comparam</Text><Text className="text-base leading-relaxed text-foreground">{result.explanation.summary}</Text></Card>
        <Card><Text className="text-xl font-semibold text-foreground">{result.winner ? 'Opção para o critério escolhido' : 'Sem troca confirmada'}</Text>{result.winner ? <Text className="text-base font-semibold text-accent">{result.foods.find((food) => food.code === result.winner)?.name}</Text> : null}<Text className="text-base leading-relaxed text-foreground">{result.explanation.suggestion}</Text>{result.reasons.map((reason) => <Text key={reason} className="text-sm leading-relaxed text-muted">{reason}</Text>)}</Card>
        <Card><Text className="text-base font-semibold text-foreground">Antes de escolher</Text><Text className="text-sm leading-relaxed text-muted">{result.explanation.attention}</Text></Card>
      </> : null}
    </>}
    <Text className="text-xs leading-relaxed text-muted">A IA pode errar. Confira as fontes e a embalagem. Estas comparações não consideram alergias ou condições de saúde e não substituem orientação de um nutricionista.</Text>
  </ScrollView>;
}
