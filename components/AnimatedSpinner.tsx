/**
 * Animated Spinner Component
 * 
 * Rotating spinner for loading states
 */

import React, { useEffect } from 'react';
import { View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useRotate } from '@/lib/animations';

interface AnimatedSpinnerProps {
  size?: number;
  color?: string;
  style?: ViewStyle;
}

/**
 * Animated Spinner
 * 
 * Usage:
 * ```tsx
 * <AnimatedSpinner size={40} color="#0a7ea4" />
 * ```
 */
export function AnimatedSpinner({
  size = 40,
  color = '#0a7ea4',
  style,
}: AnimatedSpinnerProps) {
  const rotate = useRotate();

  useEffect(() => {
    rotate.trigger();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 4,
          borderColor: `${color}20`,
          borderTopColor: color,
        },
        rotate.animatedStyle,
        style,
      ]}
    />
  );
}

/**
 * Animated Pulse Badge
 * 
 * Pulsing indicator for notifications
 */
export function AnimatedPulseBadge({
  size = 12,
  color = '#ef4444',
  style,
}: AnimatedSpinnerProps) {
  const pulse = useRotate(); // Reuse rotation for pulse effect

  useEffect(() => {
    pulse.trigger();
  }, []);

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          justifyContent: 'center',
          alignItems: 'center',
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          {
            width: size * 0.6,
            height: size * 0.6,
            borderRadius: (size * 0.6) / 2,
            backgroundColor: 'white',
          },
          pulse.animatedStyle,
        ]}
      />
    </View>
  );
}

export default AnimatedSpinner;
