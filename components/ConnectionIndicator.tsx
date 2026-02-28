/**
 * ConnectionIndicator — Visual indicator of network connection status
 * 
 * Shows connection status (online/offline) with badge for pending operations
 */

import React, { useEffect, useState } from "react";
import { View, Text, Animated } from "react-native";
import { useOffline } from "@/contexts/OfflineContext";

export function ConnectionIndicator() {
  const { isOnline, pendingOperations } = useOffline();
  const [pulseAnim] = useState(new Animated.Value(1));

  // Pulse animation when offline
  useEffect(() => {
    if (!isOnline) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 600,
            useNativeDriver: false,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: false,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isOnline, pulseAnim]);

  const dotSize = pulseAnim.interpolate({
    inputRange: [1, 1.2],
    outputRange: [8, 10],
  });

  return (
    <View className="flex-row items-center gap-2">
      <Animated.View
        style={{
          width: dotSize,
          height: dotSize,
          borderRadius: dotSize,
          backgroundColor: isOnline ? "#22C55E" : "#EF4444",
        }}
      />
      {!isOnline && pendingOperations > 0 && (
        <View className="bg-red-500 rounded-full px-1.5 py-0.5">
          <Text className="text-white text-xs font-semibold">{pendingOperations}</Text>
        </View>
      )}
    </View>
  );
}
