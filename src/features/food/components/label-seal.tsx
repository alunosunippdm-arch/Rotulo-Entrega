import { useEffect } from 'react';
import { Canvas, Path } from '@shopify/react-native-skia';
import { useThemeColor } from 'heroui-native';
import { View } from 'react-native';
import { useSharedValue, useReducedMotion, withTiming } from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';
import { withUniwind } from 'uniwind';
import { timing } from '@/lib/motion';

const SealCanvas = withUniwind(Canvas);

export function LabelSeal() {
  const progress = useSharedValue(0);
  const reduced = useReducedMotion();
  const accent = useThemeColor('accent');
  useEffect(() => {
    progress.set(0);
    progress.set(reduced ? 1 : withTiming(1, timing.enter));
    Presets.System.notificationSuccess();
  }, [progress, reduced]);
  return (
    <View className="size-8" accessibilityLabel="Rótulo encontrado">
      <SealCanvas className="flex-1">
        <Path path="M 5 17 L 13 25 L 28 7" color={accent} style="stroke" strokeWidth={3} strokeCap="round" strokeJoin="round" start={0} end={progress} />
      </SealCanvas>
    </View>
  );
}
