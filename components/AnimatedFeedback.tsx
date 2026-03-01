/**
 * Animated Feedback Components
 * 
 * Micro-interactions for success, error, and confirmation feedback
 */

import React, { useEffect } from 'react';
import { View, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useBounce, useShake, useScaleIn } from '@/lib/animations';
import * as Haptics from 'expo-haptics';

interface AnimatedFeedbackProps {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
  onDismiss?: () => void;
}

/**
 * Animated Toast Notification
 */
export function AnimatedToast({
  type,
  message,
  duration = 3000,
  onDismiss,
}: AnimatedFeedbackProps) {
  const scaleIn = useScaleIn();

  useEffect(() => {
    scaleIn.trigger();

    if (type === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (type === 'error') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    const timer = setTimeout(onDismiss, duration);
    return () => clearTimeout(timer);
  }, []);

  const bgColors: Record<string, string> = {
    success: '#22c55e',
    error: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6',
  };

  return (
    <Animated.View
      style={[
        {
          backgroundColor: bgColors[type],
          paddingVertical: 12,
          paddingHorizontal: 16,
          borderRadius: 8,
          marginHorizontal: 16,
          marginVertical: 8,
        },
        scaleIn.animatedStyle,
      ]}
    >
      <Text style={{ color: 'white', fontWeight: '600', fontSize: 14 }}>
        {message}
      </Text>
    </Animated.View>
  );
}

/**
 * Animated Success Checkmark
 */
export function AnimatedCheckmark({ size = 60 }: { size?: number }) {
  const bounce = useBounce();

  useEffect(() => {
    bounce.trigger();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#22c55e',
          justifyContent: 'center',
          alignItems: 'center',
        },
        bounce.animatedStyle,
      ]}
    >
      <Text style={{ color: 'white', fontSize: size * 0.5, fontWeight: 'bold' }}>
        ✓
      </Text>
    </Animated.View>
  );
}

/**
 * Animated Error Shake
 */
export function AnimatedErrorShake({ message }: { message: string }) {
  const shake = useShake();

  useEffect(() => {
    shake.trigger();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }, []);

  return (
    <Animated.View
      style={[
        {
          backgroundColor: '#fee2e2',
          borderLeftWidth: 4,
          borderLeftColor: '#ef4444',
          paddingVertical: 12,
          paddingHorizontal: 16,
          borderRadius: 4,
          marginHorizontal: 16,
        },
        shake.animatedStyle,
      ]}
    >
      <Text style={{ color: '#991b1b', fontWeight: '600', fontSize: 14 }}>
        {message}
      </Text>
    </Animated.View>
  );
}

/**
 * Animated Confirmation Dialog
 */
export function AnimatedConfirmation({
  title,
  message,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const scaleIn = useScaleIn();

  useEffect(() => {
    scaleIn.trigger();
  }, []);

  return (
    <Animated.View
      style={[
        {
          backgroundColor: 'white',
          borderRadius: 12,
          padding: 20,
          marginHorizontal: 16,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
          elevation: 5,
        },
        scaleIn.animatedStyle,
      ]}
    >
      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 8 }}>
        {title}
      </Text>
      <Text style={{ fontSize: 14, color: '#666', marginBottom: 16 }}>
        {message}
      </Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Animated.Pressable
          onPress={onCancel}
          style={[
            {
              flex: 1,
              paddingVertical: 10,
              borderRadius: 6,
              backgroundColor: '#e5e7eb',
              justifyContent: 'center',
              alignItems: 'center',
            },
          ]}
        >
          <Text style={{ fontWeight: '600', color: '#333' }}>Cancelar</Text>
        </Animated.Pressable>
        <Animated.Pressable
          onPress={onConfirm}
          style={[
            {
              flex: 1,
              paddingVertical: 10,
              borderRadius: 6,
              backgroundColor: '#0a7ea4',
              justifyContent: 'center',
              alignItems: 'center',
            },
          ]}
        >
          <Text style={{ fontWeight: '600', color: 'white' }}>Confirmar</Text>
        </Animated.Pressable>
      </View>
    </Animated.View>
  );
}

export default AnimatedToast;
