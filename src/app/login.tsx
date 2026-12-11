import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input, useThemeColor } from 'heroui-native';
import { Pressable } from '@/components/pressable';
import { Card } from '@/components/card';
import { Brand } from '@/components/brand';
import { GridBackground } from '@/components/grid-background';
import { Segmented } from '@/components/segmented';
import { useAuth } from '@/features/auth/auth-provider';

export default function LoginScreen() {
  const auth = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [visiblePassword, setVisiblePassword] = useState(false);
  const [slow, setSlow] = useState(false);
  const accent = useThemeColor('accent');
  useEffect(() => {
    setSlow(false);
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, [busy]);
  async function submit() {
    if (busy) return;
    setError(''); setNotice('');
    if (mode === 'signup' && password !== confirm) { setError('As senhas precisam ser iguais.'); return; }
    setBusy(true);
    try {
      if (mode === 'signup') {
        await auth.signUp(email, password);
        setPassword(''); setConfirm(''); setMode('signin');
        setNotice('Cadastro recebido. Entre com seu e-mail e senha. Se já tiver conta, use sua senha atual.');
      } else {
        await auth.signIn(email, password);
        setPassword('');
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível conectar. Tente novamente.'); }
    finally { setBusy(false); }
  }
  return <View className="flex-1 bg-background"><GridBackground /><KeyboardAwareScrollView contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6 web:mx-auto web:w-full web:max-w-lg" keyboardShouldPersistTaps="handled">
    <View className="gap-4 pt-4"><Brand large /><Text className="text-center text-3xl font-bold tracking-tight text-foreground">Suas escolhas{ '\n' }começam aqui.</Text><Text className="text-center text-base leading-relaxed text-muted">Entre para consultar alimentos e guardar seus favoritos no seu perfil.</Text></View>
    {!auth.ready ? <Text className="text-base text-muted">Verificando sessão…</Text> : <>
      {auth.configurationError ? <Card><Text accessibilityRole="alert" className="text-base text-muted">{auth.configurationError}</Text></Card> : null}
      <Segmented values={['signin', 'signup']} labels={['Entrar', 'Criar conta']} value={mode} onChange={(next) => { if (!busy) { setMode(next); setError(''); setNotice(''); } }} />
      <Card glass><View className="gap-3">
        <Text className="text-sm font-semibold text-foreground">E-mail</Text>
        <Input accessibilityLabel="E-mail" placeholder="voce@exemplo.com" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" editable={!busy} />
        <Text className="text-sm font-semibold text-foreground">Senha</Text>
        <Input accessibilityLabel="Senha" placeholder={mode === 'signup' ? 'Pelo menos 10 caracteres' : 'Sua senha'} value={password} onChangeText={setPassword} secureTextEntry={!visiblePassword} autoCapitalize="none" autoCorrect={false} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} editable={!busy} onSubmitEditing={() => { if (mode === 'signin') void submit(); }} />
        {mode === 'signup' ? <><Text className="text-sm font-semibold text-foreground">Confirmar senha</Text><Input accessibilityLabel="Confirmar senha" placeholder="Repita sua senha" value={confirm} onChangeText={setConfirm} secureTextEntry={!visiblePassword} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" editable={!busy} onSubmitEditing={() => void submit()} /></> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={visiblePassword ? 'Ocultar senha' : 'Mostrar senha'} className="min-h-12 self-start flex-row items-center gap-2" onPress={() => setVisiblePassword(!visiblePassword)}><Ionicons name={visiblePassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={accent} /><Text className="text-sm font-semibold text-accent">{visiblePassword ? 'Ocultar senha' : 'Mostrar senha'}</Text></Pressable>
        {error ? <Text accessibilityRole="alert" className="text-sm leading-relaxed text-danger">{error}</Text> : null}
        {notice ? <Text accessibilityRole="alert" className="text-sm leading-relaxed text-accent">{notice}</Text> : null}
        {busy && slow ? <Text accessibilityLiveRegion="polite" className="text-sm leading-relaxed text-muted">O primeiro acesso pode demorar enquanto o servidor inicia. Aguarde mais um pouco.</Text> : null}
        <Button isDisabled={busy || Boolean(auth.configurationError)} onPress={() => void submit()}>{busy ? 'Validando…' : mode === 'signup' ? 'Criar conta' : 'Entrar'}</Button>
      </View></Card>
      <Text className="text-xs leading-relaxed text-muted">Favoritos, consultas recentes e a comparação atual são vinculados à sua conta. Não registramos fotos da câmera nem gravações de áudio.</Text>
      <Link href="/about" className="min-h-12 py-3 text-sm font-semibold text-accent">Saiba como usamos os dados</Link>
    </>}
  </KeyboardAwareScrollView></View>;
}
