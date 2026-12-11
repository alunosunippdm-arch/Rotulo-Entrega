import { Ionicons } from '@expo/vector-icons';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useThemeColor } from 'heroui-native';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { Pressable } from '@/components/pressable';

type GlassIconButtonProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
};

export function GlassIconButton({ icon, onPress, accessibilityLabel, size = 20 }: GlassIconButtonProps) {
  const foreground = useThemeColor('foreground');

  const inner = <Ionicons name={icon} size={size} color={foreground} />;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}>
      {isLiquidGlassAvailable() ? (
        <GlassView style={styles.circle} glassEffectStyle="regular" isInteractive>
          {inner}
        </GlassView>
      ) : (
        <View className="size-11 items-center justify-center rounded-full border border-border bg-surface/80">
          {inner}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
