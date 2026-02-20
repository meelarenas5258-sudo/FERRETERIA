import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  ScrollView,
  Platform,
  Alert,
} from "react-native";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useSalesHistory, type SaleRecord } from "@/contexts/SalesHistoryContext";
import { formatPrice } from "@/lib/data";
import { generateTicketPDF } from "@/lib/ticket";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateShort(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("es-MX", { day: "2-digit", month: "short" });
}

function formatTimeShort(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
}

const PAYMENT_ICONS: Record<string, string> = {
  cash: "💵",
  card: "💳",
  transfer: "📲",
  credit: "🏦",
};

// ─── Sale Detail Modal ────────────────────────────────────────────────────────

function SaleDetailModal({
  sale,
  onClose,
}: {
  sale: SaleRecord | null;
  onClose: () => void;
}) {
  const colors = useColors();
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const handleSharePDF = useCallback(async () => {
    if (!sale) return;
    setIsGeneratingPDF(true);
    try {
      await generateTicketPDF({
        folio: sale.folio,
        date: sale.date,
        items: sale.items,
        subtotal: sale.subtotal,
        discount: sale.discount,
        tax: sale.tax,
        total: sale.total,
        paymentMethod: sale.paymentMethod,
        cashReceived: sale.cashReceived,
        change: sale.change,
      });
    } catch {
      Alert.alert("Error", "No se pudo generar el PDF del ticket.");
    } finally {
      setIsGeneratingPDF(false);
    }
  }, [sale]);

  if (!sale) return null;

  return (
    <Modal visible={!!sale} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.detailModal, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={[styles.detailHeader, { backgroundColor: colors.primary }]}>
            <View>
              <Text style={styles.detailFolio}>{sale.folio}</Text>
              <Text style={styles.detailDate}>{formatDate(sale.date)}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.detailClose}>
              <Text style={styles.detailCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.detailContent} showsVerticalScrollIndicator={false}>
            {/* Payment badge */}
            <View style={styles.paymentBadge}>
              <Text style={styles.paymentBadgeIcon}>
                {PAYMENT_ICONS[sale.paymentMethod] ?? "💰"}
              </Text>
              <Text style={[styles.paymentBadgeText, { color: colors.foreground }]}>
                {sale.paymentMethod === "cash" ? "Efectivo" :
                 sale.paymentMethod === "card" ? "Tarjeta" :
                 sale.paymentMethod === "transfer" ? "Transferencia" : "Crédito"}
              </Text>
              {sale.synced && (
                <View style={[styles.syncBadge, { backgroundColor: colors.success }]}>
                  <Text style={styles.syncBadgeText}>☁️ Sincronizado</Text>
                </View>
              )}
            </View>

            {/* Items */}
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>PRODUCTOS</Text>
            {sale.items.map((item, idx) => (
              <View
                key={idx}
                style={[styles.itemRow, { borderBottomColor: colors.border }]}
              >
                <View style={styles.itemInfo}>
                  <Text style={[styles.itemName, { color: colors.foreground }]} numberOfLines={1}>
                    {item.product.name}
                  </Text>
                  <Text style={[styles.itemMeta, { color: colors.muted }]}>
                    {formatPrice(item.product.price)} × {item.quantity}
                  </Text>
                </View>
                <Text style={[styles.itemTotal, { color: colors.foreground }]}>
                  {formatPrice(item.product.price * item.quantity)}
                </Text>
              </View>
            ))}

            {/* Totals */}
            <View style={[styles.totalsSection, { borderTopColor: colors.border }]}>
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: colors.muted }]}>Subtotal</Text>
                <Text style={[styles.totalValue, { color: colors.foreground }]}>
                  {formatPrice(sale.subtotal)}
                </Text>
              </View>
              {sale.discount > 0 && (
                <View style={styles.totalRow}>
                  <Text style={[styles.totalLabel, { color: colors.success }]}>Descuento</Text>
                  <Text style={[styles.totalValue, { color: colors.success }]}>
                    -{formatPrice(sale.discount)}
                  </Text>
                </View>
              )}
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: colors.muted }]}>IVA (16%)</Text>
                <Text style={[styles.totalValue, { color: colors.foreground }]}>
                  {formatPrice(sale.tax)}
                </Text>
              </View>
              <View style={[styles.totalRow, styles.grandTotalRow]}>
                <Text style={[styles.grandTotalLabel, { color: colors.foreground }]}>TOTAL</Text>
                <Text style={[styles.grandTotalValue, { color: colors.primary }]}>
                  {formatPrice(sale.total)}
                </Text>
              </View>
              {sale.cashReceived && sale.cashReceived > 0 && (
                <>
                  <View style={styles.totalRow}>
                    <Text style={[styles.totalLabel, { color: colors.muted }]}>Recibido</Text>
                    <Text style={[styles.totalValue, { color: colors.foreground }]}>
                      {formatPrice(sale.cashReceived)}
                    </Text>
                  </View>
                  <View style={styles.totalRow}>
                    <Text style={[styles.totalLabel, { color: colors.success }]}>Cambio</Text>
                    <Text style={[styles.totalValue, { color: colors.success }]}>
                      {formatPrice(sale.change ?? 0)}
                    </Text>
                  </View>
                </>
              )}
            </View>

            {/* PDF Button */}
            <TouchableOpacity
              style={[styles.pdfBtn, { backgroundColor: colors.accent }]}
              onPress={handleSharePDF}
              disabled={isGeneratingPDF}
            >
              <Text style={styles.pdfBtnText}>
                {isGeneratingPDF ? "⏳ Generando PDF..." : "🧾 Compartir ticket PDF"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ─── Sale Row ─────────────────────────────────────────────────────────────────

function SaleRow({
  sale,
  onPress,
}: {
  sale: SaleRecord;
  onPress: (sale: SaleRecord) => void;
}) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={[styles.saleRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={() => onPress(sale)}
      activeOpacity={0.7}
    >
      <View style={[styles.saleDate, { backgroundColor: colors.primary + "18" }]}>
        <Text style={[styles.saleDateDay, { color: colors.primary }]}>
          {formatDateShort(sale.date)}
        </Text>
        <Text style={[styles.saleDateTime, { color: colors.muted }]}>
          {formatTimeShort(sale.date)}
        </Text>
      </View>
      <View style={styles.saleInfo}>
        <View style={styles.saleTopRow}>
          <Text style={[styles.saleFolio, { color: colors.foreground }]}>{sale.folio}</Text>
          {sale.synced && <Text style={styles.syncDot}>☁️</Text>}
        </View>
        <Text style={[styles.saleItems, { color: colors.muted }]}>
          {sale.items.length} producto{sale.items.length !== 1 ? "s" : ""} ·{" "}
          {PAYMENT_ICONS[sale.paymentMethod] ?? "💰"}{" "}
          {sale.paymentMethod === "cash" ? "Efectivo" :
           sale.paymentMethod === "card" ? "Tarjeta" :
           sale.paymentMethod === "transfer" ? "Transferencia" : "Crédito"}
        </Text>
        {sale.discount > 0 && (
          <Text style={[styles.saleDiscount, { color: colors.success }]}>
            Descuento: -{formatPrice(sale.discount)}
          </Text>
        )}
      </View>
      <View style={styles.saleRight}>
        <Text style={[styles.saleTotal, { color: colors.primary }]}>
          {formatPrice(sale.total)}
        </Text>
        <Text style={[styles.saleChevron, { color: colors.muted }]}>›</Text>
      </View>
    </TouchableOpacity>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function HistoryScreen() {
  const colors = useColors();
  const { sales, isLoaded, todaySales, todayTotal, weekTotal, monthTotal } = useSalesHistory();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSale, setSelectedSale] = useState<SaleRecord | null>(null);
  const [filterPeriod, setFilterPeriod] = useState<"all" | "today" | "week" | "month">("all");

  const handleSalePress = useCallback((sale: SaleRecord) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSale(sale);
  }, []);

  const filteredSales = useMemo(() => {
    let result = sales;

    // Period filter
    const now = new Date();
    if (filterPeriod === "today") {
      const todayStr = now.toISOString().slice(0, 10);
      result = result.filter((s) => s.date.startsWith(todayStr));
    } else if (filterPeriod === "week") {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      result = result.filter((s) => s.date >= weekAgo);
    } else if (filterPeriod === "month") {
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
      result = result.filter((s) => s.date >= monthAgo);
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (s) =>
          s.folio.toLowerCase().includes(q) ||
          s.paymentMethod.toLowerCase().includes(q) ||
          s.items.some((i) => i.product.name.toLowerCase().includes(q))
      );
    }

    return result;
  }, [sales, filterPeriod, searchQuery]);

  const PERIODS = [
    { id: "all", label: "Todo" },
    { id: "today", label: "Hoy" },
    { id: "week", label: "7 días" },
    { id: "month", label: "30 días" },
  ] as const;

  return (
    <ScreenContainer containerClassName="bg-primary">
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <View>
          <Text style={styles.headerTitle}>Historial de Ventas</Text>
          <Text style={styles.headerSub}>{sales.length} venta{sales.length !== 1 ? "s" : ""} registrada{sales.length !== 1 ? "s" : ""}</Text>
        </View>
      </View>

      {/* Stats row */}
      <View style={[styles.statsRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{formatPrice(todayTotal)}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Hoy</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{formatPrice(weekTotal)}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>7 días</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{formatPrice(monthTotal)}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>30 días</Text>
        </View>
      </View>

      {/* Search */}
      <View style={[styles.searchContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ fontSize: 16 }}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Buscar por folio, producto..."
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Text style={{ color: colors.muted, fontSize: 16 }}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Period filter tabs */}
      <View style={[styles.filterRow, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        {PERIODS.map((p) => (
          <TouchableOpacity
            key={p.id}
            style={[
              styles.filterTab,
              filterPeriod === p.id && { backgroundColor: colors.primary },
            ]}
            onPress={() => setFilterPeriod(p.id)}
          >
            <Text
              style={[
                styles.filterTabText,
                { color: filterPeriod === p.id ? "#FFFFFF" : colors.muted },
              ]}
            >
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Sales list */}
      {!isLoaded ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyTitle, { color: colors.muted }]}>Cargando...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredSales}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <SaleRow sale={item} onPress={handleSalePress} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>🧾</Text>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                {searchQuery ? "Sin resultados" : "Sin ventas registradas"}
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.muted }]}>
                {searchQuery
                  ? "Prueba con otro término de búsqueda"
                  : "Las ventas completadas aparecerán aquí"}
              </Text>
            </View>
          }
        />
      )}

      {/* Sale Detail Modal */}
      <SaleDetailModal
        sale={selectedSale}
        onClose={() => setSelectedSale(null)}
      />
    </ScreenContainer>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  headerSub: {
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  statValue: {
    fontSize: 15,
    fontWeight: "800",
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "500",
  },
  statDivider: {
    width: 1,
    marginVertical: 4,
  },
  searchContainer: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingBottom: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: "center",
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: "700",
  },
  listContent: {
    padding: 12,
    gap: 8,
    paddingBottom: 24,
  },
  saleRow: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    alignItems: "center",
  },
  saleDate: {
    width: 52,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    gap: 2,
  },
  saleDateDay: {
    fontSize: 12,
    fontWeight: "800",
    textAlign: "center",
  },
  saleDateTime: {
    fontSize: 10,
    textAlign: "center",
  },
  saleInfo: {
    flex: 1,
    gap: 2,
  },
  saleTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  saleFolio: {
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "monospace",
  },
  syncDot: {
    fontSize: 12,
  },
  saleItems: {
    fontSize: 12,
  },
  saleDiscount: {
    fontSize: 11,
    fontWeight: "600",
  },
  saleRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  saleTotal: {
    fontSize: 15,
    fontWeight: "800",
  },
  saleChevron: {
    fontSize: 20,
    fontWeight: "300",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 8,
  },
  emptyEmoji: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 32,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  detailModal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
    overflow: "hidden",
  },
  detailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: 20,
  },
  detailFolio: {
    fontSize: 20,
    fontWeight: "800",
    color: "#FFFFFF",
    fontFamily: "monospace",
  },
  detailDate: {
    fontSize: 13,
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
  },
  detailClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  detailCloseText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  detailContent: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
  },
  paymentBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  paymentBadgeIcon: {
    fontSize: 22,
  },
  paymentBadgeText: {
    fontSize: 15,
    fontWeight: "700",
  },
  syncBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginLeft: "auto",
  },
  syncBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    gap: 8,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontSize: 14,
    fontWeight: "600",
  },
  itemMeta: {
    fontSize: 12,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: "700",
  },
  totalsSection: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 8,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 14,
  },
  totalValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  grandTotalRow: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.08)",
  },
  grandTotalLabel: {
    fontSize: 17,
    fontWeight: "800",
  },
  grandTotalValue: {
    fontSize: 22,
    fontWeight: "900",
  },
  pdfBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  pdfBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
});
