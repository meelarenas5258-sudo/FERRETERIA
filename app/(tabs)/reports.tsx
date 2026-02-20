import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { SAMPLE_PRODUCTS, formatPrice } from "@/lib/data";
import { useSalesHistory } from "@/contexts/SalesHistoryContext";
import { useInvenSyncContext } from "@/contexts/InvenSyncContext";
import { InvenSyncBadge } from "@/components/InvenSyncBadge";
import { Linking, Alert } from "react-native";

// Mock sales data for demonstration
const MOCK_HOURLY_SALES = [
  { hour: "8am", amount: 245000 },
  { hour: "9am", amount: 389000 },
  { hour: "10am", amount: 512000 },
  { hour: "11am", amount: 678000 },
  { hour: "12pm", amount: 890000 },
  { hour: "1pm", amount: 445000 },
  { hour: "2pm", amount: 623000 },
  { hour: "3pm", amount: 734000 },
  { hour: "4pm", amount: 567000 },
  { hour: "5pm", amount: 412000 },
  { hour: "6pm", amount: 298000 },
];

const MOCK_TOP_PRODUCTS = [
  { id: 18, name: "Monomando lavabo Helvex", sales: 12, revenue: 706800 },
  { id: 6, name: "Regulador gas LP Mabe", sales: 8, revenue: 231200 },
  { id: 9, name: "Llave ajustable 10\" Stanley", sales: 15, revenue: 330000 },
  { id: 3, name: "Tubo cobre 1/2\" x 3m", sales: 22, revenue: 704000 },
  { id: 1, name: "Llave de paso 1/2\" Urrea", sales: 35, revenue: 661500 },
];

const MOCK_CATEGORY_SALES = [
  { category: "Plomería", amount: 2345000, percentage: 32 },
  { category: "Cobre", amount: 1234000, percentage: 17 },
  { category: "PVC", amount: 987000, percentage: 13 },
  { category: "Gas", amount: 876000, percentage: 12 },
  { category: "Eléctrico", amount: 765000, percentage: 10 },
  { category: "Herramientas", amount: 654000, percentage: 9 },
  { category: "Ferretería", amount: 543000, percentage: 7 },
];

const MOCK_RECENT_TRANSACTIONS = [
  { id: "T001", time: "17:42", items: 3, total: 89500, method: "Tarjeta" },
  { id: "T002", time: "17:15", items: 1, total: 32000, method: "Efectivo" },
  { id: "T003", time: "16:58", items: 5, total: 156800, method: "Transferencia" },
  { id: "T004", time: "16:32", items: 2, total: 47300, method: "Efectivo" },
  { id: "T005", time: "16:10", items: 7, total: 234600, method: "Tarjeta" },
  { id: "T006", time: "15:45", items: 4, total: 98200, method: "Efectivo" },
  { id: "T007", time: "15:22", items: 1, total: 18900, method: "Efectivo" },
  { id: "T008", time: "14:55", items: 6, total: 312400, method: "Tarjeta" },
];

const CATEGORY_COLORS = [
  "#0057B8", "#00A651", "#FF6B00", "#DC2626", "#F59E0B", "#7C3AED", "#0891B2",
];

type Period = "today" | "week" | "month";

export default function ReportsScreen() {
  const colors = useColors();
  const [period, setPeriod] = useState<Period>("today");
  const { sales: realSales } = useSalesHistory();
  const { status: syncStatus, lastSyncedAt, syncNow, isOnline, pendingCount, dashboardUrl } = useInvenSyncContext();
  const [isSyncing, setIsSyncing] = useState(false);

  const periodMultiplier = period === "today" ? 1 : period === "week" ? 7 : 30;

  // Use real sales data when available, fallback to mock for demo
  const realTotalSales = realSales.reduce((sum, s) => sum + s.total, 0);
  const totalSales = realSales.length > 0
    ? realTotalSales
    : MOCK_HOURLY_SALES.reduce((sum, h) => sum + h.amount, 0) * periodMultiplier;
  const transactionCount = realSales.length > 0 ? realSales.length : MOCK_RECENT_TRANSACTIONS.length * periodMultiplier;
  const avgTicket = transactionCount > 0 ? Math.round(totalSales / transactionCount) : 0;

  const maxHourlySales = Math.max(...MOCK_HOURLY_SALES.map((h) => h.amount));

  const syncStatusLabel = syncStatus === "syncing" || isSyncing ? "⏳ Sincronizando..."
    : syncStatus === "success" ? `✅ ${lastSyncedAt ? lastSyncedAt.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }) : "Sincronizado"}`
    : syncStatus === "error" ? "⚠️ Error"
    : !isOnline ? "⚫ Sin conexión"
    : pendingCount > 0 ? `☁️ ${pendingCount} pendiente${pendingCount !== 1 ? "s" : ""}`
    : "🌐 InvenSync";

  const handleSyncNow = async () => {
    setIsSyncing(true);
    const result = await syncNow();
    setIsSyncing(false);
    Alert.alert(result.ok ? "Sincronización" : "Error", result.message, [
      { text: "Ver dashboard", onPress: () => Linking.openURL(dashboardUrl) },
      { text: "OK" },
    ]);
  };

  return (
    <ScreenContainer containerClassName="bg-background">
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Reportes y Ventas</Text>
          <Text style={styles.headerSubtitle}>Dashboard del negocio</Text>
        </View>
        <TouchableOpacity
          style={[styles.syncBtn, { backgroundColor: "rgba(255,255,255,0.2)" }]}
          onPress={handleSyncNow}
          disabled={syncStatus === "syncing" || isSyncing}
        >
          <InvenSyncBadge />
          <Text style={styles.syncBtnText}>{syncStatusLabel}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Period selector */}
        <View style={[styles.periodSelector, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {(["today", "week", "month"] as Period[]).map((p) => (
            <TouchableOpacity
              key={p}
              style={[
                styles.periodBtn,
                period === p && { backgroundColor: colors.primary },
              ]}
              onPress={() => setPeriod(p)}
            >
              <Text style={[
                styles.periodBtnText,
                { color: period === p ? "#FFFFFF" : colors.muted },
              ]}>
                {p === "today" ? "Hoy" : p === "week" ? "Semana" : "Mes"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* KPI Cards */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { backgroundColor: colors.primary }]}>
            <Text style={styles.kpiEmoji}>💰</Text>
            <Text style={styles.kpiValue}>{formatPrice(totalSales)}</Text>
            <Text style={styles.kpiLabel}>Ventas totales</Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: colors.success }]}>
            <Text style={styles.kpiEmoji}>🧾</Text>
            <Text style={styles.kpiValue}>{transactionCount}</Text>
            <Text style={styles.kpiLabel}>Transacciones</Text>
          </View>
        </View>
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { backgroundColor: colors.accent }]}>
            <Text style={styles.kpiEmoji}>🎯</Text>
            <Text style={styles.kpiValue}>{formatPrice(avgTicket)}</Text>
            <Text style={styles.kpiLabel}>Ticket promedio</Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: "#7C3AED" }]}>
            <Text style={styles.kpiEmoji}>📦</Text>
            <Text style={styles.kpiValue}>{SAMPLE_PRODUCTS.length}</Text>
            <Text style={styles.kpiLabel}>Productos activos</Text>
          </View>
        </View>

        {/* Hourly sales chart */}
        <View style={[styles.section, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Ventas por hora</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.barChart}>
              {MOCK_HOURLY_SALES.map((item, index) => {
                const barHeight = Math.max(8, (item.amount / maxHourlySales) * 100);
                return (
                  <View key={item.hour} style={styles.barItem}>
                    <View style={styles.barWrapper}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height: barHeight,
                            backgroundColor: index === 4 ? colors.accent : colors.primary,
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.barLabel, { color: colors.muted }]}>{item.hour}</Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {/* Top products */}
        <View style={[styles.section, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Productos más vendidos</Text>
          {MOCK_TOP_PRODUCTS.map((product, index) => (
            <View key={product.id} style={[styles.topProductRow, { borderBottomColor: colors.border }]}>
              <View style={[styles.rankBadge, { backgroundColor: index === 0 ? "#FFD700" : index === 1 ? "#C0C0C0" : index === 2 ? "#CD7F32" : colors.background }]}>
                <Text style={[styles.rankText, { color: index < 3 ? "#FFFFFF" : colors.muted }]}>
                  {index + 1}
                </Text>
              </View>
              <View style={styles.topProductInfo}>
                <Text style={[styles.topProductName, { color: colors.foreground }]} numberOfLines={1}>
                  {product.name}
                </Text>
                <Text style={[styles.topProductSales, { color: colors.muted }]}>
                  {product.sales} ventas
                </Text>
              </View>
              <Text style={[styles.topProductRevenue, { color: colors.primary }]}>
                {formatPrice(product.revenue)}
              </Text>
            </View>
          ))}
        </View>

        {/* Category breakdown */}
        <View style={[styles.section, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Ventas por categoría</Text>
          {MOCK_CATEGORY_SALES.map((cat, index) => (
            <View key={cat.category} style={styles.categoryRow}>
              <View style={styles.categoryRowLeft}>
                <View style={[styles.categoryDot, { backgroundColor: CATEGORY_COLORS[index] }]} />
                <Text style={[styles.categoryName, { color: colors.foreground }]}>{cat.category}</Text>
              </View>
              <View style={styles.categoryBarContainer}>
                <View
                  style={[
                    styles.categoryBar,
                    { width: `${cat.percentage}%`, backgroundColor: CATEGORY_COLORS[index] },
                  ]}
                />
              </View>
              <Text style={[styles.categoryPct, { color: colors.muted }]}>{cat.percentage}%</Text>
            </View>
          ))}
        </View>

        {/* Recent transactions */}
        <View style={[styles.section, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Transacciones recientes</Text>
          {MOCK_RECENT_TRANSACTIONS.map((tx) => (
            <View key={tx.id} style={[styles.txRow, { borderBottomColor: colors.border }]}>
              <View style={[styles.txIcon, { backgroundColor: colors.background }]}>
                <Text style={{ fontSize: 18 }}>
                  {tx.method === "Efectivo" ? "💵" : tx.method === "Tarjeta" ? "💳" : "📱"}
                </Text>
              </View>
              <View style={styles.txInfo}>
                <Text style={[styles.txId, { color: colors.foreground }]}>{tx.id}</Text>
                <Text style={[styles.txMeta, { color: colors.muted }]}>
                  {tx.time} · {tx.items} producto{tx.items !== 1 ? "s" : ""} · {tx.method}
                </Text>
              </View>
              <Text style={[styles.txTotal, { color: colors.primary }]}>{formatPrice(tx.total)}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "rgba(255,255,255,0.75)",
    marginTop: 2,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  periodSelector: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  periodBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  kpiRow: {
    flexDirection: "row",
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    gap: 4,
  },
  kpiEmoji: {
    fontSize: 24,
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 4,
  },
  kpiLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.8)",
    fontWeight: "600",
  },
  section: {
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 4,
  },
  // Bar chart
  barChart: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    height: 120,
    paddingBottom: 24,
  },
  barItem: {
    alignItems: "center",
    width: 32,
  },
  barWrapper: {
    height: 100,
    justifyContent: "flex-end",
  },
  bar: {
    width: 20,
    borderRadius: 4,
    minHeight: 8,
  },
  barLabel: {
    fontSize: 9,
    fontWeight: "600",
    marginTop: 4,
  },
  // Top products
  topProductRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    gap: 10,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: {
    fontSize: 13,
    fontWeight: "800",
  },
  topProductInfo: {
    flex: 1,
    gap: 2,
  },
  topProductName: {
    fontSize: 13,
    fontWeight: "600",
  },
  topProductSales: {
    fontSize: 11,
  },
  topProductRevenue: {
    fontSize: 14,
    fontWeight: "800",
  },
  // Category breakdown
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  categoryRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    width: 90,
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  categoryBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: "rgba(0,0,0,0.06)",
    borderRadius: 4,
    overflow: "hidden",
  },
  categoryBar: {
    height: "100%",
    borderRadius: 4,
  },
  categoryPct: {
    fontSize: 11,
    fontWeight: "700",
    width: 32,
    textAlign: "right",
  },
  // Transactions
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    gap: 10,
  },
  txIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  txInfo: {
    flex: 1,
    gap: 2,
  },
  txId: {
    fontSize: 13,
    fontWeight: "700",
  },
  txMeta: {
    fontSize: 11,
  },
  syncBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    maxWidth: 180,
  },
  syncBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
  },
  txTotal: {
    fontSize: 14,
    fontWeight: "800",
  },
});
