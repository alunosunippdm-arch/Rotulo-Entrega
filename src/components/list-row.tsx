import { Ionicons } from '@expo/vector-icons';
import { PressableFeedback, useThemeColor } from 'heroui-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

type ListRowProps = {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
};

export function ListRow({ title, subtitle, left, right, onPress }: ListRowProps) {
  const muted = useThemeColor('muted');
  const body = (
    <View className="flex-row items-center gap-3 py-3" style={{ minHeight: 44 }}>
      {left}
      <View className="flex-1 gap-0.5">
        <Text className="text-base text-foreground" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-sm text-muted" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {onPress ? <Ionicons name="chevron-forward" size={16} color={muted} /> : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <PressableFeedback
      onPress={() => {
        Presets.System.selection();
        onPress();
      }}>
      {body}
    </PressableFeedback>
  );
}
