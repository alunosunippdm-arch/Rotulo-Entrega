import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from 'heroui-native';
import { Pressable } from './pressable';
import { Card } from './card';

type Props = {
  title: string;
  subtitle: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  prominent?: boolean;
};

export function ActionBoard({ title, subtitle, icon, onPress, prominent = false }: Props) {
  const accent = useThemeColor('accent');
  const contrast = useThemeColor('accent-foreground');
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${subtitle}`} onPress={onPress} className="flex-1">
    <Card glass>
      <View className={prominent ? 'min-h-32 flex-row items-center gap-4' : 'min-h-36 gap-4'}>
        <View className={prominent ? 'flex-1 gap-2' : 'gap-2'}>
          {!prominent ? <Ionicons name={icon} size={28} color={accent} /> : null}
          <Text className={prominent ? 'text-2xl font-bold tracking-tight text-foreground' : 'text-lg font-semibold text-foreground'}>{title}</Text>
          <Text className="text-sm leading-relaxed text-muted">{subtitle}</Text>
        </View>
        {prominent ? <View className="size-16 items-center justify-center rounded-2xl bg-accent"><Ionicons name={icon} size={32} color={contrast} /></View> : null}
      </View>
    </Card>
  </Pressable>;
}
