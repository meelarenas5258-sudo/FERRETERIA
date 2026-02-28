import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform, View, Text, StyleSheet, TouchableOpacity, Animated } from "react-native";
import { useState, useEffect, useRef } from "react";

import { HapticTab } from "@/components/haptic-tab";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useCart } from "@/contexts/CartContext";
import { useStockAlerts } from "@/hooks/use-stock-alerts";
import { useCashRegister } from "@/contexts/CashRegisterContext";
import { useProducts } from "@/contexts/ProductsContext";
import { DrawerMenu } from "@/components/DrawerMenu";
import { LiveDataIndicator } from "@/components/LiveDataIndicator";

function CartTabIcon({ color, focused }: { color: string; focused: boolean }) {
  const { itemCount } = useCart();
  return (
    <View style={styles.iconContainer}>
      <IconSymbol size={26} name="cart.fill" color={color} />
      {itemCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{itemCount > 99 ? "99+" : itemCount}</Text>
        </View>
      )}
    </View>
  );
}

function SyncIndicator() {
  const { syncStatus, pendingChanges } = useProducts();
  const colors = useColors();
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (syncStatus === "syncing") {
      Animated.loop(
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      ).start();
    } else {
      spinValue.setValue(0);
    }
  }, [syncStatus, spinValue]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  if (syncStatus === "idle" && pendingChanges === 0) {
    return null;
  }

  const statusColor =
    syncStatus === "syncing"
      ? colors.primary
      : syncStatus === "success"
        ? colors.success
        : syncStatus === "error"
          ? colors.error
          : colors.warning;

  return (
    <View style={[styles.syncIndicator, { backgroundColor: statusColor }]}>
      {syncStatus === "syncing" && (
        <Animated.Text
          style={[
            styles.syncIcon,
            {
              transform: [{ rotate: spin }],
            },
          ]}
        >
          ⟳
        </Animated.Text>
      )}
      {syncStatus === "success" && <Text style={styles.syncIcon}>✓</Text>}
      {syncStatus === "error" && <Text style={styles.syncIcon}>✕</Text>}
      {pendingChanges > 0 && (
        <Text style={styles.syncBadge}>{pendingChanges > 9 ? "9+" : pendingChanges}</Text>
      )}
    </View>
  );
}

function HamburgerHeader() {
  const colors = useColors();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const { getLowStockProducts } = useStockAlerts();
  const { activeShift } = useCashRegister();

  const lowStockCount = getLowStockProducts().length;
  const notificationCount = lowStockCount;

  return (
    <>
      <View style={[styles.headerContainer, { backgroundColor: colors.primary }]}>
        <TouchableOpacity
          style={styles.hamburgerBtn}
          onPress={() => setDrawerVisible(true)}
        >
          <Text style={styles.hamburgerIcon}>☰</Text>
          {notificationCount > 0 && (
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationBadgeText}>
                {notificationCount > 9 ? "9+" : notificationCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ferretería POS</Text>
        <View style={styles.headerRight}>
          <LiveDataIndicator />
          <SyncIndicator />
        </View>
      </View>
      <DrawerMenu visible={drawerVisible} onClose={() => setDrawerVisible(false)} />
    </>
  );
}

export default function TabLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 8);
  const tabBarHeight = 60 + bottomPadding;

  return (
    <View style={{ flex: 1 }}>
      <HamburgerHeader />
      <View style={{ flex: 1 }}>
        <Tabs
          screenOptions={{
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.muted,
            headerShown: false,
            tabBarButton: HapticTab,
            tabBarStyle: {
              paddingTop: 8,
              paddingBottom: bottomPadding,
              height: tabBarHeight,
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              borderTopWidth: 0.5,
            },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: "Catálogo",
              tabBarIcon: ({ color }) => <IconSymbol size={26} name="house.fill" color={color} />,
            }}
          />
          <Tabs.Screen
            name="cart"
            options={{
              title: "Carrito",
              tabBarIcon: CartTabIcon,
            }}
          />
          <Tabs.Screen
            name="invoicing"
            options={{
              title: "Facturación",
              tabBarIcon: ({ color }) => <IconSymbol size={26} name="doc.fill" color={color} />,
            }}
          />
          <Tabs.Screen
            name="reports"
            options={{
              title: "Reportes",
              tabBarIcon: ({ color }) => <IconSymbol size={26} name="chart.bar.fill" color={color} />,
            }}
          />
        </Tabs>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 12,
  },
  hamburgerBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  hamburgerIcon: {
    fontSize: 20,
    fontWeight: "600",
    color: "#fff",
  },
  notificationBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#EF4444",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  notificationBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    textAlign: "center",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  syncIndicator: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  syncIcon: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  syncBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#fff",
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    fontSize: 9,
    fontWeight: "700",
    color: "#0a7ea4",
    textAlign: "center",
    lineHeight: 16,
  },
  iconContainer: {
    position: "relative",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: "#EF4444",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
});
