/**
 * Animation Utilities Library
 * 
 * Reusable animations using react-native-reanimated for smooth, performant transitions
 */

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';

/**
 * Spring animation presets
 */
export const SPRING_PRESETS = {
  gentle: { damping: 10, mass: 1, overshootClamping: false },
  bouncy: { damping: 5, mass: 0.8, overshootClamping: false },
  smooth: { damping: 15, mass: 1.2, overshootClamping: true },
  snappy: { damping: 20, mass: 0.5, overshootClamping: true },
};

/**
 * Timing animation presets
 */
export const TIMING_PRESETS = {
  fast: { duration: 150, easing: Easing.out(Easing.cubic) },
  normal: { duration: 300, easing: Easing.out(Easing.cubic) },
  slow: { duration: 500, easing: Easing.out(Easing.cubic) },
  verySlow: { duration: 800, easing: Easing.out(Easing.cubic) },
};

/**
 * Fade In animation
 */
export function useFadeIn(delay: number = 0) {
  const opacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const trigger = () => {
    opacity.value = withDelay(delay, withTiming(1, TIMING_PRESETS.normal));
  };

  return { animatedStyle, trigger, opacity };
}

/**
 * Slide In animation (from left)
 */
export function useSlideInLeft(delay: number = 0) {
  const translateX = useSharedValue(-100);
  const opacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: opacity.value,
  }));

  const trigger = () => {
    translateX.value = withDelay(delay, withSpring(0, SPRING_PRESETS.smooth));
    opacity.value = withDelay(delay, withTiming(1, TIMING_PRESETS.normal));
  };

  return { animatedStyle, trigger };
}

/**
 * Scale In animation
 */
export function useScaleIn(delay: number = 0) {
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const trigger = () => {
    scale.value = withDelay(delay, withSpring(1, SPRING_PRESETS.bouncy));
    opacity.value = withDelay(delay, withTiming(1, TIMING_PRESETS.normal));
  };

  return { animatedStyle, trigger };
}

/**
 * Pulse animation (for badges, indicators)
 */
export function usePulse() {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const trigger = () => {
    scale.value = withSequence(
      withTiming(1.2, { duration: 600, easing: Easing.inOut(Easing.ease) }),
      withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) })
    );
  };

  return { animatedStyle, trigger };
}

/**
 * Shake animation (for errors)
 */
export function useShake() {
  const translateX = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const trigger = () => {
    translateX.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
  };

  return { animatedStyle, trigger };
}

/**
 * Rotate animation
 */
export function useRotate() {
  const rotation = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const trigger = () => {
    rotation.value = withTiming(360, { duration: 1000, easing: Easing.linear });
  };

  return { animatedStyle, trigger };
}

/**
 * Bounce animation (for buttons)
 */
export function useBounce() {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const trigger = () => {
    scale.value = withSequence(
      withTiming(0.95, { duration: 80 }),
      withSpring(1, SPRING_PRESETS.bouncy)
    );
  };

  return { animatedStyle, trigger };
}

/**
 * Staggered animation for lists
 */
export function useStaggeredAnimation(itemCount: number, delay: number = 50) {
  const animations = Array.from({ length: itemCount }).map((_, index) => {
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(20);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }],
    }));

    const trigger = () => {
      opacity.value = withDelay(index * delay, withTiming(1, TIMING_PRESETS.normal));
      translateY.value = withDelay(index * delay, withSpring(0, SPRING_PRESETS.smooth));
    };

    return { animatedStyle, trigger };
  });

  return animations;
}

/**
 * Interpolate animation based on progress (0-1)
 */
export function useInterpolatedAnimation(progress: Animated.Animated.Node<number>) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress, [0, 1], [0, 1], Extrapolate.CLAMP),
    transform: [
      {
        scale: interpolate(progress, [0, 1], [0.8, 1], Extrapolate.CLAMP),
      },
    ],
  }));

  return animatedStyle;
}
