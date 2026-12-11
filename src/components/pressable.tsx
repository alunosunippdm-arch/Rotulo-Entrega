import { PressableFeedback } from 'heroui-native';
import type { ComponentProps } from 'react';
import { Presets } from 'react-native-pulsar';

export function pressHaptic(): void {
  Presets.System.selection();
}

type PressableProps = ComponentProps<typeof PressableFeedback>;

export function Pressable({ onPress, ...rest }: PressableProps) {
  return (
    <PressableFeedback
      onPress={(e) => {
        pressHaptic();
        if (typeof onPress === 'function') onPress(e);
      }}
      {...rest}
    />
  );
}
