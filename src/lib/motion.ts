import { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';


export const durations = {
  fast: 150,
  base: 200,
  gentle: 250,
  draw: 500,
} as const;

export const easings = {
  enter: Easing.out(Easing.cubic),
  exit: Easing.in(Easing.cubic),
  move: Easing.inOut(Easing.cubic),
  linear: Easing.linear,
} as const;

export const timing = {
  enter: { duration: durations.base, easing: easings.enter },
  exit: { duration: durations.fast, easing: easings.exit },
  move: { duration: durations.base, easing: easings.move },
  draw: { duration: durations.draw, easing: easings.enter },
} as const;

export const fadeIn = FadeIn.duration(durations.base).easing(easings.enter);

export const fadeOut = FadeOut.duration(durations.fast).easing(easings.exit);

export const reflow = LinearTransition.duration(durations.gentle);

export function enterStaggered(index: number) {
  return FadeInDown.duration(durations.gentle)
    .easing(easings.enter)
    .delay(Math.min(index, 8) * 40);
}

export const imageFade = 200;

export const springs = {
  press: { dampingRatio: 1, duration: durations.base },
  settle: { dampingRatio: 0.95, duration: 300 },
} as const;
