import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

type ParallaxHeroProps = {
  hero: ReactNode;
  heroHeight?: number;
  children: ReactNode;
};

export function ParallaxHero({ hero, heroHeight = 320, children }: ParallaxHeroProps) {
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.set(e.contentOffset.y);
  });

  const heroStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          y.get(),
          [-heroHeight, 0, heroHeight],
          [-heroHeight / 2, 0, heroHeight * 0.5],
        ),
      },
      { scale: interpolate(y.get(), [-heroHeight, 0], [2, 1], Extrapolation.CLAMP) },
    ],
  }));

  return (
    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
      <Animated.View style={[{ height: heroHeight, overflow: 'hidden' }, heroStyle]}>{hero}</Animated.View>
      {                                                                                         }
      <View className="bg-background">{children}</View>
    </Animated.ScrollView>
  );
}
