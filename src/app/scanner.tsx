import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { CameraView } from 'expo-camera';
import { Link } from 'expo-router';
import { Button, Input, Skeleton } from 'heroui-native';
import { withUniwind } from 'uniwind';
import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { useScannerScreen } from '@/features/food/hooks/use-scanner-screen';
import { foodQueries } from '@/features/food/queries/food-queries';
import { useFoodStore } from '@/features/food/store/food-store';
import { ProductReading } from '@/features/food/components/product-reading';

const BarcodeCamera = withUniwind(CameraView);
export default function ScannerScreen() {
  const [code, setCode] = useState('');
  const [manual, setManual] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [manualError, setManualError] = useState('');
  const { permission, allowCamera, scanned, focused, cameraError, onCameraError, checking, requesting, resetScanner } = useScannerScreen(setCode);
  const cached = useFoodStore((s) => s.foods[code]);
  const query = useQuery({ ...foodQueries.label(code), enabled: Boolean(code), initialData: cached, initialDataUpdatedAt: cached ? Date.parse(cached.fetchedAt) : undefined });
  const food = query.data;
  useEffect(() => { if (food) useFoodStore.getState().record(food); }, [food]);
  function restart() { resetScanner(); setCode(''); setManual(''); setManualError(''); }
  function submitManual() {
    const value = manual.replace(/\s/g, '');
    if (!/^\d{8,14}$/.test(value)) { setManualError('Informe somente os oito a quatorze dígitos do código de barras.'); return; }
    setManualError(''); setCode(value);
  }
  return <ScrollView keyboardShouldPersistTaps="handled" className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6 web:mx-auto web:w-full web:max-w-2xl">
    <Link href="/" replace className="min-h-12 py-3 self-start text-base font-semibold text-accent">‹ Voltar ao início</Link>
    <View className="gap-2"><Text className="text-xs font-medium uppercase tracking-widest text-accent">Rótulo · Leitura</Text><Text className="text-3xl font-bold tracking-tight text-foreground">Leia e entenda.</Text><Text className="text-base leading-relaxed text-muted">Leia o código da embalagem e ouça as informações aqui mesmo.</Text></View>
    <View className="gap-3">
      <View className={code || !permission?.granted || cameraError || checking ? 'min-h-56 overflow-hidden rounded-3xl bg-surface-secondary' : 'h-56 overflow-hidden rounded-3xl bg-surface-secondary'}>
        {code ? <View className="flex-1 items-center justify-center gap-3 p-5"><Text className="text-lg font-semibold text-foreground">{query.isError ? 'Consulta não concluída' : food ? 'Produto consultado' : 'Consultando produto…'}</Text><Text selectable className="text-base font-mono text-muted">{code}</Text><Text className="text-sm text-center text-muted">Câmera pausada. Leia os dados abaixo ou inicie outra leitura.</Text></View> : permission?.granted && focused && !cameraError && !checking ? <>
          <BarcodeCamera className="absolute inset-0" facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} onBarcodeScanned={scanned} onMountError={onCameraError} />
          <View pointerEvents="none" className="absolute inset-8 items-center justify-center rounded-2xl border-2 border-accent"><Text className="bg-background px-3 py-2 text-sm font-semibold text-foreground">Centralize o código de barras</Text></View>
        </> : <View className="flex-1 items-center justify-center gap-3 p-5"><Text className="text-lg font-semibold text-center text-foreground">{checking ? 'Verificando câmera…' : 'Leia ou digite o código'}</Text><Text className="text-sm text-center leading-relaxed text-muted">{cameraError ?? 'Permita a câmera para ler a embalagem. Nenhuma foto ou gravação é salva.'}</Text>{!checking && !permission?.granted ? <Button isDisabled={requesting} onPress={() => { pressHaptic(); void allowCamera(); }}>{requesting ? 'Abrindo…' : permission?.canAskAgain === false ? 'Ver permissões' : 'Permitir câmera'}</Button> : null}</View>}
      </View>
      {code ? <Button variant="secondary" onPress={restart}>Ler outro produto</Button> : <Button variant="secondary" onPress={() => setShowManual(!showManual)}>{showManual ? 'Ocultar entrada manual' : 'Digitar código de barras'}</Button>}
    </View>
    {!code && showManual ? <Card><Text className="text-base font-semibold text-foreground">Código de barras</Text><Input accessibilityLabel="Código de barras do produto" value={manual} onChangeText={setManual} keyboardType="number-pad" maxLength={20} placeholder="Digite os números da embalagem" /><Button onPress={submitManual}>Consultar produto</Button>{manualError ? <Text accessibilityRole="alert" className="text-sm text-danger">{manualError}</Text> : null}</Card> : null}
    {code && query.isPending ? <View className="gap-3"><Text accessibilityLiveRegion="polite" className="text-base text-muted">Consultando a fonte do produto…</Text><Skeleton className="h-24 rounded-2xl" /></View> : null}
    {code && query.isError ? <Card><Text className="text-xl font-semibold text-foreground">Não conseguimos consultar</Text><Text accessibilityRole="alert" className="text-base leading-relaxed text-muted">{query.error.message}</Text><Button onPress={() => void query.refetch()}>Tentar novamente</Button><Link href="/search" className="min-h-12 py-3 text-base font-semibold text-accent">Consultar a TBCA</Link><Text className="text-xs leading-relaxed text-muted">A referência da TBCA é genérica e não substitui o rótulo desta marca.</Text></Card> : null}
    {code && food && !query.isError ? <ProductReading key={food.code} food={food} /> : null}
    {code && food ? <Button variant="secondary" isDisabled={query.isFetching} onPress={() => void query.refetch()}>{query.isFetching ? 'Atualizando fonte…' : 'Atualizar dados'}</Button> : null}
    {!code ? <Text className="text-xs leading-relaxed text-muted">A leitura de barras consulta o Open Food Facts. Você também pode buscar alimentos genéricos da TBCA pelo nome.</Text> : null}
  </ScrollView>;
}
