import '@/global.css';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HeroUINativeProvider } from 'heroui-native';
import { Text, View, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { ThemeSwitchHost } from '@/components/theme-switch-host';
import { GridBackground } from '@/components/grid-background';
import { Brand } from '@/components/brand';
import { AuthProvider, useAuth } from '@/features/auth/auth-provider';
import { ProfileProvider, useProfile } from '@/features/profile/profile-provider';

const queryClient = new QueryClient();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <HeroUINativeProvider>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <ThemeSwitchHost>
              <QueryClientProvider client={queryClient}>
                <AuthProvider><ProfileProvider><RootNavigator /></ProfileProvider></AuthProvider>
              </QueryClientProvider>
            </ThemeSwitchHost>
          </ThemeProvider>
        </HeroUINativeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { ready, session } = useAuth();
  const profile = useProfile();
  if (!ready || (session && (profile.owner !== session.user.id || !profile.status.ready))) {
    return <View className="flex-1 items-center justify-center gap-5 bg-background"><GridBackground /><Brand large /><Text accessibilityLiveRegion="polite" className="text-base text-muted">Abrindo sua conta…</Text></View>;
  }
  return <Stack screenOptions={{ headerShown: false }}>
    <Stack.Protected guard={Boolean(session)}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="scanner" />
      <Stack.Screen name="search" />
      <Stack.Screen name="product" />
      <Stack.Screen name="assistant" />
    </Stack.Protected>
    <Stack.Protected guard={!session}><Stack.Screen name="login" /></Stack.Protected>
    <Stack.Screen name="about" />
  </Stack>;
}
