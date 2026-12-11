import { Tabs, TabList, TabTrigger, TabSlot, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from 'heroui-native';
import { Pressable } from '@/components/pressable';

export function AppTabs() {
  return <Tabs>
    <TabSlot style={{ height: '100%' }} />
    <TabList asChild>
      <TabBar>
          <TabTrigger name="index" href="/" asChild><TabButton icon="home-outline">Início</TabButton></TabTrigger>
          <TabTrigger name="compare" href="/compare" asChild><TabButton icon="swap-horizontal-outline">Alternativas</TabButton></TabTrigger>
          <TabTrigger name="saved" href="/saved" asChild><TabButton icon="bookmark-outline">Salvos</TabButton></TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild><TabButton icon="person-outline">Perfil</TabButton></TabTrigger>
      </TabBar>
    </TabList>
  </Tabs>;
}

export function TabButton({ children, isFocused, icon, ...props }: TabTriggerSlotProps & { icon: ComponentProps<typeof Ionicons>['name'] }) {
  const accent = useThemeColor('accent');
  const contrast = useThemeColor('accent-foreground');
  const muted = useThemeColor('muted');
  return <Pressable {...props} style={{ flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center" }} className={isFocused ? 'min-h-14 flex-1 items-center justify-center gap-1 rounded-full bg-accent px-2 py-2' : 'min-h-14 flex-1 items-center justify-center gap-1 rounded-full px-2 py-2'}>
    <Ionicons name={icon} size={22} color={isFocused ? contrast : muted} />
    <Text className={isFocused ? 'text-xs font-semibold text-accent-foreground' : 'text-xs font-medium text-muted'}>{children}</Text>
  </Pressable>;
}

function TabBar({ children, ...props }: ComponentProps<typeof View>) {
  return (
    <View {...props} style={[props.style, { position: "absolute", bottom: 0, left: 0, width: "100%", flexDirection: "column", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, paddingTop: 8 }]}>
      <View style={{ width: "100%", maxWidth: 672, flexDirection: "row", alignItems: "center" }} className="gap-1 rounded-full border border-border bg-surface/95 p-2">
        {children}
      </View>
    </View>
  );
}
