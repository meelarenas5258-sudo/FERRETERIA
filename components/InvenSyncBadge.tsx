/**
 * InvenSyncBadge — Compact status indicator for InvenSync connection
 *
 * Shows a colored dot + label indicating the current sync state:
 *   🟢 En línea   — connected and idle
 *   🔵 Sincronizando — push/pull in progress
 *   🟡 Pendiente  — items queued for sync
 *   🔴 Error      — last sync failed
 *   ⚫ Sin conexión — InvenSync unreachable
 */

import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useInvenSyncContext } from "@/contexts/InvenSyncContext";
import { useColors } from "@/hooks/use-colors";
import type { SyncStatus } from "@/lib/invensync";

interface InvenSyncBadgeProps {
  /** If true, show the full label next to the dot */
  showLabel?: boolean;
  /** Called when the badge is pressed (e.g., open sync panel) */
  onPress?: () => void;
}

function statusConfig(
  status: SyncStatus,
  isOnline: boolean,
  pendingCount: number
): { color: string; label: string; pulse: boolean } {
  if (!isOnline) return { color: "#6B7280", label: "Sin conexión", pulse: false };
  if (status === "syncing") return { color: "#3B82F6", label: "Sincronizando…", pulse: true };
  if (status === "error") return { color: "#EF4444", label: "Error de sync", pulse: false };
  if (status === "success") return { color: "#22C55E", label: "Sincronizado", pulse: false };
  if (pendingCount > 0) return { color: "#F59E0B", label: `${pendingCount} pendiente${pendingCount !== 1 ? "s" : ""}`, pulse: false };
  return { color: "#22C55E", label: "InvenSync", pulse: false };
}

export function InvenSyncBadge({ showLabel = false, onPress }: InvenSyncBadgeProps) {
  const { status, isOnline, pendingCount } = useInvenSyncContext();
  const colors = useColors();
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const { color, label, pulse } = statusConfig(status, isOnline, pendingCount);

  useEffect(() => {
    if (pulse) {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.3, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      animation.start();
      return () => animation.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [pulse, pulseAnim]);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.container, pressed && { opacity: 0.7 }]}
    >
      <Animated.View
        style={[
          styles.dot,
          { backgroundColor: color, opacity: pulseAnim },
        ]}
      />
      {showLabel && (
        <Text style={[styles.label, { color: colors.muted }]} numberOfLines={1}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: "500",
  },
});
