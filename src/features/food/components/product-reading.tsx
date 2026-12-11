import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Button, Input } from 'heroui-native';
import { Card } from '@/components/card';
import { Section } from '@/components/section';
import { ProductIdentity } from './product-identity';
import { ReadingControls } from './reading-controls';
import { Alternatives } from './alternatives';
import { OfficialAlternatives } from './official-alternatives';
import { useFoodStore } from '../store/food-store';
import { useReadingVoice } from '../hooks/use-reading-voice';
import { missingNutrientLabel } from '../utils/nutrient-display';
import { parseAmount, portionNumber, portionRows, portionSpeech, scaleValue } from '../utils/portion';
import type { Food } from '../types/food';
import { authConfig, useAuth } from '@/features/auth/auth-provider';

type Explanation = { summary: string; attention: string; provider: string; model: string; generatedAt: string };
export function ProductReading({ food }: { food: Food }) {
  const auth = useAuth();
  const [quantity, setQuantity] = useState('100');
  const [explanation, setExplanation] = useState<Explanation | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  const saved = useFoodStore((s) => s.saved.includes(food.code));
  const voice = useReadingVoice();
  const stopVoice = useRef(voice.stop); stopVoice.current = voice.stop;
  const amount = parseAmount(quantity);
  const identity = `${food.code}|${food.fetchedAt}|${quantity}|${auth.session?.user.id ?? ''}`;
  const currentIdentity = useRef(identity); currentIdentity.current = identity;
  useEffect(() => {
    request.current?.abort(); stopVoice.current(); setExplanation(null); setError(''); setBusy(false);
    return () => { request.current?.abort(); stopVoice.current(); };
  }, [identity]);
  async function explain() {
    if (!amount || busy || !auth.session) return;
    voice.stop(); setError(''); setExplanation(null); setBusy(true);
    const captured = identity;
    const controller = new AbortController(); request.current = controller;
    const timer = setTimeout(() => controller.abort(), 65000);
    try {
      const token = await auth.getAccessToken();
      const response = await fetch(`${authConfig.url}/ai/product`, { method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: food.code, amount, base: food.base }), signal: controller.signal,
      });
      const body = await response.json();
      if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : 'Não foi possível gerar a explicação.');
      if (!body.explanation || typeof body.explanation.summary !== 'string' || typeof body.explanation.attention !== 'string') throw new Error('A explicação veio incompleta.');
      const expected = { kcal: scaleValue(food.kcal, amount), sugars: scaleValue(food.sugars, amount), saturated: scaleValue(food.saturated, amount), fiber: scaleValue(food.fiber, amount), protein: scaleValue(food.protein, amount), salt: scaleValue(food.salt, amount), sodium: scaleValue(food.official?.sodium, amount), sodiumAdded: scaleValue(food.official?.sodiumAdded, amount), addedSugar: scaleValue(food.official?.addedSugar, amount), addedSalt: scaleValue(food.official?.addedSalt, amount) };
      if (body.evidence?.code !== food.code || body.evidence?.base !== food.base || body.evidence?.amount !== amount || !body.evidence?.nutrients || Object.entries(expected).some(([name, value]) => value === null ? body.evidence.nutrients[name] !== null : typeof body.evidence.nutrients[name] !== 'number' || Math.abs(body.evidence.nutrients[name] - value) > 0.000001)) throw new Error('Os dados da fonte mudaram. Toque em Atualizar dados e peça a explicação novamente.');
      if (request.current === controller && currentIdentity.current === captured && !controller.signal.aborted) setExplanation({ ...body.explanation, provider: body.provider, model: body.model, generatedAt: body.generatedAt });
    } catch (e) {
      if (request.current === controller && currentIdentity.current === captured) setError(controller.signal.aborted ? 'A explicação demorou além do esperado. Os dados continuam disponíveis para leitura.' : e instanceof Error ? e.message : 'Não foi possível conectar à IA.');
    } finally { clearTimeout(timer); if (request.current === controller && currentIdentity.current === captured) setBusy(false); }
  }
  return <>
    <ProductIdentity food={food} label={food.source === 'tbca' ? 'Referência · TBCA' : 'Produto encontrado'} />
    {food.official?.qualityHold ? <Text accessibilityRole="alert" className="text-sm text-warning">Valores desta ficha em revisão. Ela não participa das sugestões nem das explicações com IA.</Text> : null}
    <Card>
      <Text className="text-xl font-semibold text-foreground">Quanto você vai consumir?</Text>
      <Text className="text-sm leading-relaxed text-muted">Informe a quantidade em {food.base === 'ml' ? 'mililitros' : 'gramas'}. Começamos com a referência de 100 {food.base}; ajuste para a quantidade desejada.</Text>
      <View className="flex-row items-center gap-3"><Input className="flex-1" accessibilityLabel={`Quantidade em ${food.base === 'ml' ? 'mililitros' : 'gramas'}`} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" maxLength={8} /><Text className="text-lg font-semibold text-foreground">{food.base}</Text></View>
      <Text className="text-xs leading-relaxed text-muted">A quantidade é informada por você. O código de barras não mede o consumo. Não é uma recomendação de porção.</Text>
      {amount === null ? <Text accessibilityRole="alert" className="text-sm text-danger">Informe um valor maior que zero e até 10.000, com até duas casas decimais.</Text> : null}
    </Card>
    {amount !== null ? <Section title={`Estimativa para ${portionNumber(amount)} ${food.base}`}>
      <Card list>{portionRows(food, amount).map((row) => <View key={row.label} className="flex-row justify-between gap-4 py-4"><Text className="flex-1 text-base text-foreground">{row.label}</Text><Text className="text-base font-semibold tabular-nums text-foreground">{row.value === null ? missingNutrientLabel(row.status) : `${portionNumber(row.value)} ${row.unit}`}</Text></View>)}</Card>
      <Text className="text-xs leading-relaxed text-muted">Cálculo proporcional aos valores por 100 {food.base}. Dado ausente não significa zero.{food.source === 'tbca' ? ' O sódio está em mg. Açúcar adicionado não equivale a açúcares totais.' : ' Confira o rótulo e os alérgenos na embalagem.'}</Text>
    </Section> : null}
    {amount !== null ? <ReadingControls text={portionSpeech(food, amount)} label="Ouvir informações" /> : null}
    <Section title="Opções para comparar">
      {food.source === 'tbca' ? <OfficialAlternatives food={food} /> : <Alternatives food={food} />}
    </Section>
    <Card>
      <Text className="text-lg font-semibold text-foreground">Entenda os dados</Text>
      <Text className="text-sm leading-relaxed text-muted">A leitura em áudio usa os dados da tabela. Se quiser, peça ao Gemini uma explicação curta sobre o produto.</Text>
      <Button variant="secondary" isDisabled={busy || amount === null || !auth.ready || !auth.session || !auth.configured} onPress={() => void explain()}>{busy ? 'Gerando explicação…' : 'Explicar com IA'}</Button>
      {!auth.session ? <Link href="/login" className="min-h-12 py-3 text-sm font-semibold text-accent">Entrar para usar a explicação com IA</Link> : null}
      <Text className="text-xs leading-relaxed text-muted">Somente ao pedir a explicação: o código, a quantidade e a unidade vão ao backend, que consulta a fonte e envia os dados nutricionais ao Google Gemini. E-mail, senha, imagem e áudio não são enviados à IA.</Text>
      {error ? <Text accessibilityRole="alert" className="text-sm leading-relaxed text-danger">{error}</Text> : null}
      {explanation ? <View className="gap-3" accessibilityLiveRegion="polite"><Text className="text-base leading-relaxed text-foreground">{explanation.summary}</Text><Text className="text-sm leading-relaxed text-muted">{explanation.attention}</Text><Button variant="secondary" onPress={() => voice.speaking ? voice.stop() : void voice.read(`${explanation.summary} ${explanation.attention}`)}>{voice.speaking ? 'Parar áudio' : 'Ouvir explicação'}</Button><Text className="text-xs text-muted">Gerado por {explanation.provider} · {explanation.model}. A IA pode errar; confira os dados acima.</Text></View> : null}
    </Card>
    <View className="gap-3"><Button variant="secondary" onPress={() => saved ? useFoodStore.getState().unsave(food.code) : useFoodStore.getState().save(food.code)}>{saved ? 'Remover dos salvos' : 'Salvar produto'}</Button><Link href={{ pathname: '/product', params: { code: food.code } }} className="min-h-12 py-3 text-base font-semibold text-accent">Ver tabela, fontes e alternativas</Link><Button variant="secondary" onPress={() => { useFoodStore.getState().compare(food.code); router.push('/compare'); }}>Adicionar à comparação</Button></View>
    <Text className="text-xs leading-relaxed text-muted">Fotos: contribuidores do Open Food Facts · CC BY-SA. Ilustrações genéricas identificadas como ilustrativas.</Text>
    <Text className="text-xs leading-relaxed text-muted">Fonte: {food.source === 'tbca' ? 'TBCA · composição de alimentos. Referência de alimento e preparo.' : 'Open Food Facts (ODbL), base colaborativa.'} Consultado em {new Date(food.fetchedAt).toLocaleDateString('pt-BR')}. Informações educativas; não substituem orientação individual de um nutricionista.</Text>
  </>;
}
