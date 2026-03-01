/**
 * Animated Button Component
 * 
 * Button with scale, bounce, and haptic feedback animations
 */

import React from 'react';
import { Pressable, PressableProps, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useBounce } from '@/lib/animations';

interface AnimatedButtonProps extends PressableProps {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  haptic?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Animated Button with bounce and haptic feedback
 * 
 * Usage:
 * ```tsx
 * <AnimatedButton 
 *   label="Agregar al carrito" 
 *   onPress={handleAddToCart}
 *   variant="primary"
 *   haptic
 * />
 * ```
 */
export function AnimatedButton({
  label,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  haptic = true,
  ...props
}: AnimatedButtonProps) {
  const bounce = useBounce();

  const handlePress = () => {
    bounce.trigger();
    if (haptic) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress?.();
  };

  const baseStyle: ViewStyle = {
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: disabled ? 0.5 : 1,
  };

  const sizeStyles: Record<string, ViewStyle> = {
    small: { paddingVertical: 8, paddingHorizontal: 12 },
    medium: { paddingVertical: 12, paddingHorizontal: 16 },
    large: { paddingVertical: 16, paddingHorizontal: 24 },
  };

  const variantStyles: Record<string, ViewStyle> = {
    primary: { backgroundColor: '#0a7ea4' },
    secondary: { backgroundColor: '#e5e7eb', borderWidth: 1, borderColor: '#0a7ea4' },
    danger: { backgroundColor: '#ef4444' },
  };

  const textColorStyle = variant === 'secondary' ? '#0a7ea4' : '#ffffff';

  return (
    <AnimatedPressable
      onPress={handlePress}
      disabled={disabled}
      style={[bounce.animatedStyle, baseStyle, sizeStyles[size], variantStyles[variant]]}
      {...props}
    >
      <Text style={{ color: textColorStyle, fontWeight: '600', fontSize: 16 }}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

export default AnimatedButton;
