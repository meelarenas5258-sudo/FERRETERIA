import React, { useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Modal,
  ScrollView,
  Platform,
} from "react-native";
import { useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/use-colors";
import { useCart } from "@/contexts/CartContext";
import { useCashRegister } from "@/contexts/CashRegisterContext";
import { useStockAlerts } from "@/hooks/use-stock-alerts";

const DRAWER_WIDTH = 240;
const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface DrawerMenuProps {
  visible: boolean;
  onClose: () => void;
}

interface NavItem {
  route: string;
  label: string;
  icon: string;
  description: string;
  badge?: number | string;
  badgeColor?: string;
}

export function DrawerMenu({ visible, onClose }: DrawerMenuProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const { itemCount } = useCart();
  const { activeShift } = useCashRegister();
  const { getLowStockProducts } = useStockAlerts();
  const lowStockProducts = getLowStockProducts();

  const handleOpen = useCallback(() => {
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 45,
        friction: 9,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [slideAnim, overlayAnim]);

  const handleClose = useCallback(() => {
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: -DRAWER_WIDTH,
        tension: 55,
        friction: 11,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  }, [slideAnim, overlayAnim, onClose]);

  React.useEffect(() => {
    if (visible) {
      handleOpen();
    }
  }, [visible, handleOpen]);

  const navigate = useCallback(
    (route: string) => {
      handleClose();
      setTimeout(() => {
        router.push(route as any);
      }, 240);
    },
    [handleClose, router],
  );

  const secondaryItems: NavItem[] = [
    {
      route: "/(tabs)/admin",
      label: "Administración",
      icon: "⚙️",
      description: "Productos e inventario",
      badge: lowStockProducts.length > 0 ? lowStockProducts.length : undefined,
      badgeColor: "#EF4444",
    },
    {
      route: "/(tabs)/customers",
      label: "Clientes",
      icon: "👥",
      description: "Gestión de clientes",
    },
    {
      route: "/(tabs)/cashregister",
      label: "Caja",
      icon: "🏧",
      description: "Control de turnos",
      badge: activeShift ? "Activo" : undefined,
      badgeColor: activeShift ? "#22C55E" : undefined,
    },
    {
      route: "/(tabs)/history",
      label: "Historial",
      icon: "📋",
      description: "Historial de ventas",
    },
  ];

  const isActive = (route: string) => pathname === route;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <Animated.View
        style={[
          styles.overlay,
          {
            backgroundColor: overlayAnim.interpolate({
              inputRange: [0, 1],
              outputRange: ["rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0.35)"],
            }),
          },
        ]}
      >
        <TouchableOpacity
          style={styles.overlayTouchable}
          activeOpacity={1}
          onPress={handleClose}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.drawerContainer,
          {
            transform: [{ translateX: slideAnim }],
            backgroundColor: colors.surface,
          },
        ]}
      >
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Menú
          </Text>
          <TouchableOpacity
            onPress={handleClose}
            style={styles.closeBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {activeShift && (
            <View
              style={[
                styles.activeShiftCard,
                { backgroundColor: colors.primary + "12", borderColor: colors.primary },
              ]}
            >
              <Text style={[styles.shiftLabel, { color: colors.primary }]}>
                🟢 Turno Activo
              </Text>
              <Text style={[styles.shiftValue, { color: colors.foreground }]}>
                ${activeShift.openingFund.toFixed(2)}
              </Text>
            </View>
          )}

          <View style={styles.section}>
            {secondaryItems.map((item) => (
              <TouchableOpacity
                key={item.route}
                style={[
                  styles.navItem,
                  isActive(item.route) && {
                    backgroundColor: colors.primary + "15",
                    borderLeftColor: colors.primary,
                    borderLeftWidth: 3,
                  },
                ]}
                onPress={() => navigate(item.route)}
              >
                <View style={styles.navItemContent}>
                  <Text style={styles.navItemIcon}>{item.icon}</Text>
                  <View style={styles.navItemText}>
                    <Text
                      style={[
                        styles.navItemLabel,
                        {
                          color: isActive(item.route) ? colors.primary : colors.foreground,
                          fontWeight: isActive(item.route) ? "700" : "600",
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text style={[styles.navItemDesc, { color: colors.muted }]}>
                      {item.description}
                    </Text>
                  </View>
                </View>
                {item.badge && (
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: item.badgeColor || colors.primary },
                    ]}
                  >
                    <Text style={styles.badgeText}>{item.badge}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  overlayTouchable: {
    ...StyleSheet.absoluteFillObject,
  },
  drawerContainer: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    zIndex: 1000,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 10,
  },
  header: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: "rgba(0, 0, 0, 0.08)",
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  closeBtn: {
    position: "absolute",
    right: 10,
    top: 8,
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    backgroundColor: "rgba(0, 0, 0, 0.04)",
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#999",
  },
  content: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  activeShiftCard: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
    marginHorizontal: 4,
  },
  shiftLabel: {
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 3,
  },
  shiftValue: {
    fontSize: 13,
    fontWeight: "600",
  },
  section: {
    marginBottom: 12,
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginBottom: 4,
    borderRadius: 8,
  },
  navItemContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  navItemIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  navItemText: {
    flex: 1,
  },
  navItemLabel: {
    fontSize: 12,
    marginBottom: 1,
  },
  navItemDesc: {
    fontSize: 10,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
    marginLeft: 6,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
  },
});
