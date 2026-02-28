/**
 * LiveDataIndicator — Shows pulsing green dot when real-time subscriptions are active
 */

import React, { useEffect } from "react";
import { View, Text } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { useProductSubscription, useSalesSubscription } from "@/hooks/use-product-subscription";

export function LiveDataIndicator() {
  const { isSubscribed: productsLive } = useProductSubscription();
  const { isSubscribed: salesLive } = useSalesSubscription();

  const isLive = productsLive || salesLive;
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (isLive) {
      opacity.value = withRepeat(
        withTiming(0.4, {
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true
      );
    } else {
      opacity.value = 0.5;
    }
  }, [isLive, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (!isLive) {
    return null;
  }

  return (
    <View className="flex-row items-center gap-1">
      <Animated.View
        style={[
          animatedStyle,
          {
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: "#22c55e",
          },
        ]}
      />
      <Text className="text-xs text-green-600 font-medium">En vivo</Text>
    </View>
  );
}
