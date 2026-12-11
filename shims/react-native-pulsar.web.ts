const noop = (): void => undefined;

const inertPresets: any = new Proxy(function () {} as unknown as object, {
  get: (_target, key) => (key === "then" || typeof key === "symbol" ? undefined : inertPresets),
  apply: () => undefined,
});

export const Presets = inertPresets;

export enum HapticSupport {
  NO_SUPPORT = 0,
  LIMITED_SUPPORT = 1,
  STANDARD_SUPPORT = 2,
  ADVANCED_SUPPORT = 3,
}

export enum RealtimeComposerStrategy {
  ENVELOPE = 0,
  PRIMITIVE_TICK = 1,
  PRIMITIVE_COMPLEX = 2,
  ENVELOPE_WITH_DISCRETE_PRIMITIVES = 3,
}

export const Settings = {
  enableHaptics: noop,
  enableSound: noop,
  enableCache: noop,
  clearCache: noop,
  preloadPresets: noop,
  stopHaptics: noop,
  shutDownEngine: noop,
  getHapticsSupportLevel: () => HapticSupport.NO_SUPPORT,
  forceHapticsSupportLevel: noop,
  enableImpulseCompositionMode: noop,
  setRealtimeComposerStrategy: noop,
} as const;

export const useRealtimeComposer = () => ({
  start: noop,
  set: noop,
  playDiscrete: noop,
  stop: noop,
  isActive: () => false,
});

export const usePatternComposer = () => ({
  play: noop,
  stop: noop,
  parse: noop,
  isParsed: () => false,
});

export const useAdaptiveHaptics = () => ({ play: noop });
