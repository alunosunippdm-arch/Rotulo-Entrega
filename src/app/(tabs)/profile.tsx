import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, useThemeColor } from 'heroui-native';
import { Card } from '@/components/card';
import { useAuth } from '@/features/auth/auth-provider';
import { useProfile } from '@/features/profile/profile-provider';
import { useFoodStore } from '@/features/food/store/food-store';

export default function ProfileScreen() {
  const auth = useAuth();
  const { status, sync } = useProfile();
  const saved = useFoodStore((s) => s.saved.length);
  const history = useFoodStore((s) => s.history.length);
  const [leaving, setLeaving] = useState(false);
  const accent = useThemeColor('accent');
  async function signOut() { setLeaving(true); try { await auth.signOut(); } finally { setLeaving(false); } }
  return <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6 web:mx-auto web:w-full web:max-w-2xl">
    <View className="gap-2"><Ionicons name="person-circle-outline" size={40} color={accent} /><Text className="text-3xl font-bold text-foreground">Seu perfil</Text><Text selectable className="text-base text-muted">{auth.session?.user.email}</Text></View>
    <Card><Text className="text-xl font-semibold text-foreground">Suas escolhas</Text><Text className="text-base text-foreground">{saved} favoritos · {history} consultas recentes</Text><Text className="text-sm leading-relaxed text-muted">Guardamos até cem favoritos, as quarenta consultas mais recentes e o par atual da comparação.</Text><Link href="/saved" className="min-h-12 py-3 text-base font-semibold text-accent">Ver meus alimentos</Link></Card>
    <Card><Text className="text-xl font-semibold text-foreground">Sincronização</Text><Text accessibilityLiveRegion="polite" className="text-base text-foreground">{status.busy ? 'Sincronizando seus alimentos…' : status.pending ? `${status.pending} alterações aguardando envio` : status.lastSynced ? 'Seus alimentos estão sincronizados' : 'Aguardando conexão com o servidor'}</Text>
      {status.error ? <Text accessibilityRole="alert" className="text-sm leading-relaxed text-danger">{status.error}</Text> : null}
      {status.lastSynced ? <Text className="text-xs text-muted">Última sincronização: {new Date(status.lastSynced).toLocaleString('pt-BR')}</Text> : null}
      <Text className="text-sm leading-relaxed text-muted">Sem conexão, as alterações ficam neste aparelho e serão reenviadas quando o app conseguir conectar. Em outro celular, você verá o que já chegou ao servidor.</Text>
      <Button variant="secondary" isDisabled={status.busy} onPress={() => void sync()}>Sincronizar agora</Button>
    </Card>
    <Link href="/about" className="min-h-12 py-3 text-base font-semibold text-accent">Fontes e uso dos dados</Link>
    {status.pending ? <Text className="text-sm leading-relaxed text-warning">Há alterações pendentes. Se sair agora, elas continuarão neste aparelho e serão reenviadas quando você entrar nesta conta novamente.</Text> : null}
    <Button variant="secondary" isDisabled={leaving} onPress={() => void signOut()}>{leaving ? 'Saindo…' : 'Sair da conta'}</Button>
  </ScrollView>;
}
