import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from 'heroui-native';
import { useRef } from 'react';
import { useColorScheme, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { type ThemeChoice, useThemeSwitch } from '@/components/theme-switch-host';

type ThemeToggleButtonProps = {
  size?: number;
  onSwitched?: (next: ThemeChoice) => void;
};

export function ThemeToggleButton({ size = 20, onSwitched }: ThemeToggleButtonProps) {
  const scheme = useColorScheme();
  const switchTheme = useThemeSwitch();
  const foreground = useThemeColor('foreground');
  const ref = useRef<View>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);

  const isDark = scheme === 'dark';

  const onLayout = () => {
    ref.current?.measureInWindow((x, y, w, h) => {
      origin.current = { x: x + w / 2, y: y + h / 2 };
    });
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      onPress={() => {
        const next: ThemeChoice = isDark ? 'light' : 'dark';
        switchTheme(next, origin.current ?? undefined);
        onSwitched?.(next);
      }}
    >
      <View ref={ref} onLayout={onLayout} className="size-11 items-center justify-center rounded-full">
        <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={size} color={foreground} />
      </View>
    </Pressable>
  );
}
