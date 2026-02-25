import React, { useRef, useCallback } from "react";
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

const DRAWER_WIDTH = 280;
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
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();
  }, [slideAnim, overlayAnim]);

  const handleClose = useCallback(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 0,
        duration: 240,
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
      }, 260);
    },
    [handleClose, router],
  );

  const secondaryItems: NavItem[] = [
    {
      route: "/(tabs)/admin",
      label: "Administración",
      icon: "⚙️",
      description: "Gestión de productos e inventario",
      badge: lowStockProducts.length > 0 ? lowStockProducts.length : undefined,
      badgeColor: colors.warning,
    },
    {
      route: "/(tabs)/customers",
      label: "Clientes",
      icon: "👥",
      description: "Catálogo de clientes y RFC",
    },
    {
      route: "/(tabs)/cashregister",
      label: "Caja",
      icon: "🏧",
      description: activeShift ? "Turno activo en curso" : "Sin turno activo",
      badge: activeShift ? "●" : undefined,
      badgeColor: activeShift ? colors.success : undefined,
    },
    {
      route: "/(tabs)/history",
      label: "Historial de Ventas",
      icon: "📋",
      description: "Registro de todas las ventas",
    },
  ];

  const primaryItems: NavItem[] = [
    {
      route: "/(tabs)/index",
      label: "Catálogo",
      icon: "🏪",
      description: "Buscar y agregar productos",
    },
    {
      route: "/(tabs)/cart",
      label: "Carrito",
      icon: "🛒",
      description: "Cobro y checkout",
      badge: itemCount > 0 ? itemCount : undefined,
      badgeColor: colors.primary,
    },
    {
      route: "/(tabs)/invoice",
      label: "Facturación CFDI",
      icon: "🧾",
      description: "Generar facturas electrónicas",
    },
    {
      route: "/(tabs)/reports",
      label: "Reportes",
      icon: "📊",
      description: "Estadísticas y ventas",
    },
  ];

  const isActive = (route: string) => {
    const seg = route.replace("/(tabs)/", "").replace("/index", "");
    return pathname.includes(seg === "" ? "index" : seg);
  };

  if (!visible) return null;

  return (
    <Modal transparent animationType="none" visible={visible} onRequestClose={handleClose}>
      {/* Overlay */}
      <Animated.View
        style={[styles.overlay, { opacity: overlayAnim }]}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={handleClose} activeOpacity={1} />
      </Animated.View>

      {/* Drawer panel */}
      <Animated.View
        style={[
          styles.drawer,
          {
            backgroundColor: colors.background,
            transform: [{ translateX: slideAnim }],
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 16,
            borderRightColor: colors.border,
          },
        ]}
      >
        {/* Header */}
        <View style={[styles.drawerHeader, { borderBottomColor: colors.border, backgroundColor: colors.primary }]}>
          <View style={styles.drawerHeaderContent}>
            <Text style={styles.drawerLogo}>🔧</Text>
            <View>
              <Text style={styles.drawerTitle}>Ferretería POS</Text>
              <Text style={styles.drawerSubtitle}>Sistema de Punto de Venta</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.drawerContent} showsVerticalScrollIndicator={false}>
          {/* Primary navigation */}
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>PRINCIPAL</Text>
          {primaryItems.map((item) => (
            <TouchableOpacity
              key={item.route}
              style={[
                styles.navItem,
                {
                  backgroundColor: isActive(item.route)
                    ? colors.primary + "18"
                    : "transparent",
                  borderLeftColor: isActive(item.route) ? colors.primary : "transparent",
                },
              ]}
              onPress={() => navigate(item.route)}
            >
              <Text style={styles.navIcon}>{item.icon}</Text>
              <View style={styles.navTextGroup}>
                <Text
                  style={[
                    styles.navLabel,
                    {
                      color: isActive(item.route) ? colors.primary : colors.foreground,
                      fontWeight: isActive(item.route) ? "700" : "600",
                    },
                  ]}
                >
                  {item.label}
                </Text>
                <Text style={[styles.navDesc, { color: colors.muted }]}>{item.description}</Text>
              </View>
              {item.badge !== undefined && (
                <View style={[styles.navBadge, { backgroundColor: item.badgeColor ?? colors.primary }]}>
                  <Text style={styles.navBadgeText}>{item.badge}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}

          {/* Divider */}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Secondary navigation */}
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>GESTIÓN</Text>
          {secondaryItems.map((item) => (
            <TouchableOpacity
              key={item.route}
              style={[
                styles.navItem,
                {
                  backgroundColor: isActive(item.route)
                    ? colors.primary + "18"
                    : "transparent",
                  borderLeftColor: isActive(item.route) ? colors.primary : "transparent",
                },
              ]}
              onPress={() => navigate(item.route)}
            >
              <Text style={styles.navIcon}>{item.icon}</Text>
              <View style={styles.navTextGroup}>
                <Text
                  style={[
                    styles.navLabel,
                    {
                      color: isActive(item.route) ? colors.primary : colors.foreground,
                      fontWeight: isActive(item.route) ? "700" : "600",
                    },
                  ]}
                >
                  {item.label}
                </Text>
                <Text style={[styles.navDesc, { color: colors.muted }]}>{item.description}</Text>
              </View>
              {item.badge !== undefined && (
                <View style={[styles.navBadge, { backgroundColor: item.badgeColor ?? colors.primary }]}>
                  <Text style={styles.navBadgeText}>{item.badge}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}

          {/* Shift status card */}
          {activeShift && (
            <View style={[styles.shiftCard, { backgroundColor: colors.success + "18", borderColor: colors.success }]}>
              <Text style={[styles.shiftCardTitle, { color: colors.success }]}>● Turno Activo</Text>
              <Text style={[styles.shiftCardText, { color: colors.muted }]}>
                Fondo: ${activeShift.openingFund.toFixed(2)}
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Footer */}
        <View style={[styles.drawerFooter, { borderTopColor: colors.border }]}>
          <Text style={[styles.footerText, { color: colors.muted }]}>Ferretería POS v1.8</Text>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  drawer: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    borderRightWidth: 1,
    elevation: 16,
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "transparent",
  },
  drawerHeaderContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  drawerLogo: {
    fontSize: 28,
  },
  drawerTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  drawerSubtitle: {
    fontSize: 11,
    color: "rgba(255,255,255,0.75)",
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  drawerContent: {
    flex: 1,
    paddingTop: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 8,
    borderRadius: 10,
    borderLeftWidth: 3,
    marginBottom: 2,
    gap: 12,
  },
  navIcon: {
    fontSize: 22,
    width: 30,
    textAlign: "center",
  },
  navTextGroup: {
    flex: 1,
  },
  navLabel: {
    fontSize: 14,
    lineHeight: 18,
  },
  navDesc: {
    fontSize: 11,
    marginTop: 1,
    lineHeight: 14,
  },
  navBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  navBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  shiftCard: {
    margin: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  shiftCardTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  shiftCardText: {
    fontSize: 12,
    marginTop: 2,
  },
  drawerFooter: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center",
  },
  footerText: {
    fontSize: 11,
  },
});
