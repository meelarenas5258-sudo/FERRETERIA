import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform, View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useState } from "react";

import { HapticTab } from "@/components/haptic-tab";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useCart } from "@/contexts/CartContext";
import { useStockAlerts } from "@/hooks/use-stock-alerts";
import { useCashRegister } from "@/contexts/CashRegisterContext";
import { DrawerMenu } from "@/components/DrawerMenu";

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
              elevation: 8,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: -2 },
              shadowOpacity: 0.08,
              shadowRadius: 4,
            },
            tabBarLabelStyle: {
              fontSize: 11,
              fontWeight: "600",
              marginTop: 2,
            },
          }}
        >
          {/* Main tabs - only 4 visible */}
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
              tabBarIcon: ({ color, focused }) => (
                <CartTabIcon color={color} focused={focused} />
              ),
            }}
          />
          <Tabs.Screen
            name="invoice"
            options={{
              title: "Facturas",
              tabBarIcon: ({ color }) => <IconSymbol size={26} name="doc.text.fill" color={color} />,
            }}
          />
          <Tabs.Screen
            name="reports"
            options={{
              title: "Reportes",
              tabBarIcon: ({ color }) => <IconSymbol size={26} name="chart.bar.fill" color={color} />,
            }}
          />

          {/* Secondary tabs - hidden from tab bar, accessible via drawer */}
          <Tabs.Screen
            name="admin"
            options={{
              title: "Admin",
              tabBarButton: () => null,
              tabBarIcon: ({ color }) => <IconSymbol size={26} name="gearshape.fill" color={color} />,
            }}
          />
          <Tabs.Screen
            name="customers"
            options={{
              title: "Clientes",
              tabBarButton: () => null,
              tabBarIcon: ({ color }) => <IconSymbol size={26} name="person.2.fill" color={color} />,
            }}
          />
          <Tabs.Screen
            name="cashregister"
            options={{
              title: "Caja",
              tabBarButton: () => null,
              tabBarIcon: ({ color }) => <IconSymbol size={26} name="lock.fill" color={color} />,
            }}
          />
          <Tabs.Screen
            name="history"
            options={{
              title: "Historial",
              tabBarButton: () => null,
              tabBarIcon: ({ color }) => <IconSymbol size={26} name="clock.fill" color={color} />,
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
    paddingHorizontal: 10,
    paddingVertical: 8,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  hamburgerBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  hamburgerIcon: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  notificationBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: "#DC2626",
    borderRadius: 10,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  notificationBadgeText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: "700",
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    flex: 1,
    textAlign: "center",
  },
  iconContainer: {
    position: "relative",
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: "#DC2626",
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
});
