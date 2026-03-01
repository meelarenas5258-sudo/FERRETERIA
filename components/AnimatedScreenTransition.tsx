/**
 * Animated Screen Transition Component
 * 
 * Wraps screen content with fade/slide animations for smooth transitions
 */

import React, { useEffect } from 'react';
import { View, ViewProps } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useFadeIn, useSlideInLeft } from '@/lib/animations';

interface AnimatedScreenTransitionProps extends ViewProps {
  children: React.ReactNode;
  type?: 'fade' | 'slideLeft' | 'slideRight';
  delay?: number;
}

/**
 * Animated Screen Transition
 * 
 * Usage:
 * ```tsx
 * <AnimatedScreenTransition type="slideLeft">
 *   <YourScreenContent />
 * </AnimatedScreenTransition>
 * ```
 */
export function AnimatedScreenTransition({
  children,
  type = 'fade',
  delay = 0,
  style,
  ...props
}: AnimatedScreenTransitionProps) {
  const fadeIn = useFadeIn(delay);
  const slideIn = useSlideInLeft(delay);

  useEffect(() => {
    if (type === 'fade') {
      fadeIn.trigger();
    } else if (type === 'slideLeft') {
      slideIn.trigger();
    }
  }, [type]);

  const animatedStyle = type === 'fade' ? fadeIn.animatedStyle : slideIn.animatedStyle;

  return (
    <Animated.View style={[{ flex: 1 }, animatedStyle, style]} {...props}>
      {children}
    </Animated.View>
  );
}

export default AnimatedScreenTransition;
