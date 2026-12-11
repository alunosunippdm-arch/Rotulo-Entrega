import {
  Canvas,
  Circle,
  Group,
  Image,
  Mask,
  Rect,
  Skia,
  type SkImage,
} from '@shopify/react-native-skia';
import { createContext, use, useCallback, useRef, useState } from 'react';
import { Appearance, PixelRatio, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { captureScreen } from 'react-native-view-shot';
import { scheduleOnRN } from 'react-native-worklets';
import { Uniwind } from 'uniwind';

export type ThemeChoice = 'light' | 'dark' | 'system';

interface SwitchOrigin {
  x: number;
  y: number;
}

type ThemeSwitchFn = (next: ThemeChoice, origin?: SwitchOrigin) => void;

const ThemeSwitchContext = createContext<ThemeSwitchFn | null>(null);

export const useThemeSwitch = (): ThemeSwitchFn => {
  const fn = use(ThemeSwitchContext);
  if (!fn) {
    return (next: ThemeChoice) => Uniwind.setTheme(next);
  }
  return fn;
};

const ANIMATION_DURATION = 500;
const SWITCH_DELAY = 100;

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

function resolveTarget(next: ThemeChoice): 'light' | 'dark' {
  if (next === 'light' || next === 'dark') return next;
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}

function getMaxRadius(cx: number, cy: number, w: number, h: number): number {
  const dx = Math.max(cx, w - cx);
  const dy = Math.max(cy, h - cy);
  return Math.hypot(dx, dy);
}

export function ThemeSwitchHost({ children }: { children: React.ReactNode }) {
  const pd = PixelRatio.get();
  const [overlay, setOverlay] = useState<SkImage | null>(null);
  const [animationType, setAnimationType] = useState<'circular' | 'circularInverted'>('circular');
  const animating = useRef(false);

  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const circleRadius = useSharedValue(0);
  const circleCenterX = useSharedValue(screenWidth / 2);
  const circleCenterY = useSharedValue(screenHeight / 2);

  const finishSwitch = useCallback(() => {
    setOverlay(null);
    animating.current = false;
  }, []);

  const switchTheme = useCallback<ThemeSwitchFn>(
    async (next, origin) => {
      if (animating.current) return;

      const currentResolved = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
      const targetResolved = resolveTarget(next);
      if (currentResolved === targetResolved) {
        Uniwind.setTheme(next);
        return;
      }

      animating.current = true;
      const mode: 'circular' | 'circularInverted' =
        currentResolved === 'dark' ? 'circularInverted' : 'circular';

      const centerX = origin?.x ?? screenWidth / 2;
      const centerY = origin?.y ?? screenHeight / 2;
      circleCenterX.set(centerX);
      circleCenterY.set(centerY);

      let snapshot: SkImage | null = null;
      try {
        const base64 = await captureScreen({ format: 'png', result: 'base64' });
        const data = Skia.Data.fromBase64(base64);
        snapshot = Skia.Image.MakeImageFromEncoded(data);
      } catch {
        snapshot = null;
      }
      if (!snapshot) {
        Uniwind.setTheme(next);
        animating.current = false;
        return;
      }
      setAnimationType(mode);
      setOverlay(snapshot);

      await wait(SWITCH_DELAY);

      Uniwind.setTheme(next);

      const maxRadius = getMaxRadius(centerX, centerY, screenWidth, screenHeight);
      const easing = Easing.inOut(Easing.cubic);

      const onComplete = (finished?: boolean) => {
        'worklet';
        if (finished) scheduleOnRN(finishSwitch);
      };

      if (mode === 'circular') {
        circleRadius.set(0);
        circleRadius.set(withTiming(maxRadius, { duration: ANIMATION_DURATION, easing }, onComplete));
      } else {
        circleRadius.set(maxRadius);
        circleRadius.set(withTiming(0, { duration: ANIMATION_DURATION, easing }, onComplete));
      }
    },
    [circleCenterX, circleCenterY, circleRadius, screenWidth, screenHeight, finishSwitch],
  );

  const renderMask = () => {
    if (animationType === 'circular') {
      return (
        <Group>
          <Rect height={screenHeight} width={screenWidth} color="white" />
          <Circle cx={circleCenterX} cy={circleCenterY} r={circleRadius} color="black" />
        </Group>
      );
    }
    return (
      <Group>
        <Circle cx={circleCenterX} cy={circleCenterY} r={circleRadius} color="white" />
      </Group>
    );
  };

  return (
    <ThemeSwitchContext.Provider value={switchTheme}>
      <View collapsable={false} style={styles.container}>
        {children}

        {overlay ? (
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            <Mask mode="luminance" mask={renderMask()}>
              <Image image={overlay} x={0} y={0} width={overlay.width() / pd} height={overlay.height() / pd} />
            </Mask>
          </Canvas>
        ) : null}
      </View>
    </ThemeSwitchContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
