import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from 'heroui-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { durations, easings, timing } from '@/lib/motion';

type LikeButtonProps = {
  liked: boolean;
  onLiked: (next: boolean) => void;
  size?: number;
};

type ParticleSpec = {
  kind: 'heart' | 'sparkle';
  angle: number;
  dist: number;
  rot: string;
  size: number;
  delay: number;
};

function makeBurst(): ParticleSpec[] {
  const specs: ParticleSpec[] = [];
  for (let i = 0; i < 4; i++) {
    specs.push({
      kind: 'heart',
      angle: Math.random() * 2 * Math.PI,
      dist: 18 + Math.random() * 10,
      rot: `${Math.round((Math.random() - 0.5) * 50)}deg`,
      size: 7 + Math.round(Math.random() * 3),
      delay: Math.random() * 90,
    });
  }
  for (let i = 0; i < 3; i++) {
    specs.push({
      kind: 'sparkle',
      angle: -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2,
      dist: 22 + Math.random() * 10,
      rot: `${Math.round((Math.random() - 0.5) * 40)}deg`,
      size: 8 + Math.round(Math.random() * 3),
      delay: 40 + Math.random() * 100,
    });
  }
  return specs;
}

function BurstParticle({ spec, color }: { spec: ParticleSpec; color: string }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withDelay(spec.delay, withTiming(1, { duration: 500, easing: easings.enter })));
  }, [progress, spec.delay]);

  const style = useAnimatedStyle(() => {
    const p = progress.get();
    const fade = p < 0.2 ? p / 0.2 : Math.max(0, 1 - (p - 0.2) / 0.8);
    return {
      opacity: fade,
      transform: [
        { translateX: Math.cos(spec.angle) * spec.dist * p },
        { translateY: Math.sin(spec.angle) * spec.dist * p },
        { scale: 0.5 + 0.5 * Math.min(1, p * 1.6) },
        { rotate: spec.rot },
      ],
    };
  });

  if (spec.kind === 'heart') {
    return (
      <Animated.View pointerEvents="none" className="absolute" style={style}>
        <Ionicons name="heart" size={spec.size} color={color} />
      </Animated.View>
    );
  }
  return (
    <Animated.Text pointerEvents="none" style={[{ position: 'absolute', fontSize: spec.size }, style]}>
      ✨
    </Animated.Text>
  );
}

function BurstRing({ color }: { color: string }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withTiming(1, { duration: 450, easing: easings.enter }));
  }, [progress]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.7 * (1 - progress.get()),
    transform: [{ scale: 0.5 + progress.get() * 1.1 }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      className="absolute size-6 rounded-full border"
      style={[style, { borderColor: color, borderWidth: 1.5 }]}
    />
  );
}

export function LikeButton({ liked, onLiked, size = 22 }: LikeButtonProps) {
  const accent = useThemeColor('accent');
  const muted = useThemeColor('muted');
  const scale = useSharedValue(1);
  const [burstKey, setBurstKey] = useState(0);
  const [particles, setParticles] = useState<ParticleSpec[]>([]);

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const onPress = () => {
    const next = !liked;
    if (next) {
      scale.set(0);
      scale.set(
        withDelay(
          50,
          withSequence(
            withTiming(1.25, { duration: 250, easing: easings.enter }),
            withTiming(1, timing.enter),
          ),
        ),
      );
      setParticles(makeBurst());
      setBurstKey((k) => k + 1);
    } else {
      scale.set(
        withSequence(
          withTiming(0.85, { duration: durations.fast / 2, easing: easings.exit }),
          withTiming(1, { duration: durations.fast, easing: easings.enter }),
        ),
      );
    }
    onLiked(next);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={liked ? 'Remove from favorites' : 'Add to favorites'}
      onPress={onPress}
    >
      <View className="size-11 items-center justify-center">
        {liked && burstKey > 0 ? (
          <View key={burstKey} className="absolute items-center justify-center" pointerEvents="none">
            <BurstRing color={accent} />
            {particles.map((spec, i) => (
              <BurstParticle key={i} spec={spec} color={accent} />
            ))}
          </View>
        ) : null}
        <Animated.View style={heartStyle}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={size} color={liked ? accent : muted} />
        </Animated.View>
      </View>
    </Pressable>
  );
}
