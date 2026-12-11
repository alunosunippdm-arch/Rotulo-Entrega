import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Uniwind } from 'uniwind';

export type ThemeChoice = 'light' | 'dark' | 'system';

export function ThemeSwitchHost({ children }: { children: ReactNode }) {
  return <View className="flex-1">{children}</View>;
}

export function useThemeSwitch() {
  return (next: ThemeChoice, _origin?: { x: number; y: number }) => Uniwind.setTheme(next);
}
