/**
 * Cash Register Screen — Daily shift open/close with PDF corte de caja
 */
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  FlatList,
  Platform,
} from "react-native";
import * as Haptics from "expo-haptics";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useCashRegister, type Shift } from "@/contexts/CashRegisterContext";
import { formatPrice } from "@/lib/data";

// ─── PDF Generator ────────────────────────────────────────────────────────────

function generateCortePDF(shift: Shift, totals: ReturnType<typeof useCashRegister>["totals"]): string {
  const openedAt = new Date(shift.openedAt).toLocaleString("es-MX");
  const closedAt = shift.closedAt ? new Date(shift.closedAt).toLocaleString("es-MX") : "—";
  const diff = totals.difference;
  const diffColor = diff === null ? "#666" : diff >= 0 ? "#16a34a" : "#dc2626";
  const diffText = diff === null ? "—" : diff >= 0 ? `+${formatPrice(diff)}` : formatPrice(diff);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; margin: 0; padding: 20px; color: #111; }
    .header { text-align: center; border-bottom: 2px solid #1e40af; padding-bottom: 12px; margin-bottom: 16px; }
    .title { font-size: 20px; font-weight: bold; color: #1e40af; }
    .subtitle { font-size: 13px; color: #666; margin-top: 4px; }
    .section { margin-bottom: 16px; }
    .section-title { font-size: 13px; font-weight: bold; color: #1e40af; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; margin-bottom: 8px; }
    .row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 13px; }
    .row.total { font-weight: bold; font-size: 15px; border-top: 1px solid #e5e7eb; padding-top: 6px; margin-top: 4px; }
    .diff { font-size: 16px; font-weight: bold; color: ${diffColor}; text-align: center; padding: 10px; background: #f9fafb; border-radius: 8px; margin-top: 8px; }
    .footer { text-align: center; font-size: 11px; color: #999; margin-top: 20px; border-top: 1px solid #e5e7eb; padding-top: 10px; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: bold; }
    .badge-open { background: #dcfce7; color: #16a34a; }
    .badge-closed { background: #fee2e2; color: #dc2626; }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">🏪 Ferretería POS</div>
    <div class="subtitle">Corte de Caja — Turno ${shift.id.replace("shift_", "")}</div>
    <div class="subtitle">
      <span class="badge ${shift.status === 'open' ? 'badge-open' : 'badge-closed'}">
        ${shift.status === 'open' ? 'TURNO ABIERTO' : 'TURNO CERRADO'}
      </span>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Información del turno</div>
    <div class="row"><span>Apertura:</span><span>${openedAt}</span></div>
    <div class="row"><span>Cierre:</span><span>${closedAt}</span></div>
    <div class="row"><span>Fondo inicial:</span><span>${formatPrice(shift.openingFund)}</span></div>
    <div class="row"><span>Retiros:</span><span>-${formatPrice(shift.withdrawals)}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Ventas por método de pago</div>
    <div class="row"><span>💵 Efectivo (${shift.cashSales.length} ventas):</span><span>${formatPrice(totals.cashSalesTotal)}</span></div>
    <div class="row"><span>💳 Tarjeta (${shift.cardSales.length} ventas):</span><span>${formatPrice(totals.cardSalesTotal)}</span></div>
    <div class="row"><span>🏦 Transferencia (${shift.transferSales.length} ventas):</span><span>${formatPrice(totals.transferSalesTotal)}</span></div>
    <div class="row total"><span>Total ventas:</span><span>${formatPrice(totals.totalSales)}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Arqueo de caja</div>
    <div class="row"><span>Efectivo esperado:</span><span>${formatPrice(totals.expectedCash)}</span></div>
    <div class="row"><span>Efectivo contado:</span><span>${shift.closingCash !== null ? formatPrice(shift.closingCash) : "—"}</span></div>
    <div class="diff">Diferencia: ${diffText}</div>
    ${shift.notes ? `<div class="row" style="margin-top:8px"><span>Notas:</span><span>${shift.notes}</span></div>` : ""}
  </div>

  <div class="footer">
    Generado el ${new Date().toLocaleString("es-MX")} · Ferretería POS v1.6
  </div>
</body>
</html>`;
}

// ─── Open Shift Form ──────────────────────────────────────────────────────────

function OpenShiftView({ onOpen, colors }: { onOpen: (fund: number) => void; colors: ReturnType<typeof useColors> }) {
  const [fund, setFund] = useState("500");

  return (
    <View style={styles.centerCard}>
      <Text style={styles.shiftEmoji}>🔓</Text>
      <Text style={[styles.shiftTitle, { color: colors.foreground }]}>Abrir turno</Text>
      <Text style={[styles.shiftSubtitle, { color: colors.muted }]}>
        Ingresa el fondo inicial en efectivo para comenzar el turno
      </Text>
      <View style={styles.fundRow}>
        <Text style={[styles.fundLabel, { color: colors.muted }]}>Fondo inicial ($)</Text>
        <TextInput
          style={[styles.fundInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.foreground }]}
          value={fund}
          onChangeText={setFund}
          keyboardType="decimal-pad"
          placeholder="0.00"
          placeholderTextColor={colors.muted}
        />
      </View>
      <TouchableOpacity
        style={[styles.openBtn, { backgroundColor: colors.success }]}
        onPress={() => {
          const amount = parseFloat(fund) || 0;
          if (amount < 0) { Alert.alert("Error", "El fondo no puede ser negativo"); return; }
          onOpen(amount);
        }}
      >
        <Text style={styles.openBtnText}>🔓 Abrir turno</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Active Shift View ────────────────────────────────────────────────────────

function ActiveShiftView({
  shift,
  totals,
  onClose,
  onWithdrawal,
  colors,
}: {
  shift: Shift;
  totals: ReturnType<typeof useCashRegister>["totals"];
  onClose: (cash: number, notes: string) => void;
  onWithdrawal: (amount: number) => void;
  colors: ReturnType<typeof useColors>;
}) {
  const [closingCash, setClosingCash] = useState("");
  const [notes, setNotes] = useState("");
  const [withdrawalAmt, setWithdrawalAmt] = useState("");
  const [showClose, setShowClose] = useState(false);

  const openedAt = new Date(shift.openedAt).toLocaleString("es-MX", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* Status banner */}
      <View style={[styles.statusBanner, { backgroundColor: colors.success + "20", borderColor: colors.success }]}>
        <Text style={[styles.statusBannerText, { color: colors.success }]}>
          🟢 Turno activo desde {openedAt}
        </Text>
      </View>

      {/* Sales summary */}
      <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>📊 Resumen del turno</Text>
        <View style={styles.summaryRow}>
          <View style={[styles.summaryItem, { backgroundColor: colors.success + "15" }]}>
            <Text style={[styles.summaryValue, { color: colors.success }]}>{formatPrice(totals.cashSalesTotal)}</Text>
            <Text style={[styles.summaryLabel, { color: colors.muted }]}>💵 Efectivo</Text>
            <Text style={[styles.summaryCount, { color: colors.muted }]}>{shift.cashSales.length} ventas</Text>
          </View>
          <View style={[styles.summaryItem, { backgroundColor: colors.primary + "15" }]}>
            <Text style={[styles.summaryValue, { color: colors.primary }]}>{formatPrice(totals.cardSalesTotal)}</Text>
            <Text style={[styles.summaryLabel, { color: colors.muted }]}>💳 Tarjeta</Text>
            <Text style={[styles.summaryCount, { color: colors.muted }]}>{shift.cardSales.length} ventas</Text>
          </View>
          <View style={[styles.summaryItem, { backgroundColor: colors.warning + "15" }]}>
            <Text style={[styles.summaryValue, { color: colors.warning }]}>{formatPrice(totals.transferSalesTotal)}</Text>
            <Text style={[styles.summaryLabel, { color: colors.muted }]}>🏦 Transfer</Text>
            <Text style={[styles.summaryCount, { color: colors.muted }]}>{shift.transferSales.length} ventas</Text>
          </View>
        </View>
        <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
          <Text style={[styles.totalLabel, { color: colors.muted }]}>Total ventas</Text>
          <Text style={[styles.totalValue, { color: colors.foreground }]}>{formatPrice(totals.totalSales)}</Text>
        </View>
        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { color: colors.muted }]}>Efectivo esperado en caja</Text>
          <Text style={[styles.totalValue, { color: colors.primary }]}>{formatPrice(totals.expectedCash)}</Text>
        </View>
      </View>

      {/* Withdrawal */}
      <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>💸 Registrar retiro</Text>
        <View style={styles.withdrawRow}>
          <TextInput
            style={[styles.withdrawInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
            value={withdrawalAmt}
            onChangeText={setWithdrawalAmt}
            keyboardType="decimal-pad"
            placeholder="Monto a retirar"
            placeholderTextColor={colors.muted}
          />
          <TouchableOpacity
            style={[styles.withdrawBtn, { backgroundColor: colors.warning }]}
            onPress={() => {
              const amt = parseFloat(withdrawalAmt) || 0;
              if (amt <= 0) return;
              onWithdrawal(amt);
              setWithdrawalAmt("");
              Alert.alert("✅ Retiro registrado", `${formatPrice(amt)} retirado de caja`);
            }}
          >
            <Text style={styles.withdrawBtnText}>Registrar</Text>
          </TouchableOpacity>
        </View>
        {shift.withdrawals > 0 && (
          <Text style={[styles.withdrawTotal, { color: colors.warning }]}>
            Total retirado: {formatPrice(shift.withdrawals)}
          </Text>
        )}
      </View>

      {/* Close shift */}
      {!showClose ? (
        <TouchableOpacity
          style={[styles.closeBtn, { backgroundColor: "#DC2626" }]}
          onPress={() => setShowClose(true)}
        >
          <Text style={styles.closeBtnText}>🔒 Cerrar turno y generar corte</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: "#DC2626" }]}>
          <Text style={[styles.cardTitle, { color: "#DC2626" }]}>🔒 Cerrar turno</Text>
          <Text style={[styles.fieldLabel, { color: colors.muted }]}>Efectivo contado en caja ($)</Text>
          <TextInput
            style={[styles.fundInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground, marginBottom: 12 }]}
            value={closingCash}
            onChangeText={setClosingCash}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={colors.muted}
          />
          {closingCash && (
            <View style={[styles.diffPreview, {
              backgroundColor: (parseFloat(closingCash) - totals.expectedCash) >= 0 ? colors.success + "20" : "#DC262620",
            }]}>
              <Text style={[styles.diffText, {
                color: (parseFloat(closingCash) - totals.expectedCash) >= 0 ? colors.success : "#DC2626",
              }]}>
                Diferencia: {(parseFloat(closingCash) - totals.expectedCash) >= 0 ? "+" : ""}
                {formatPrice(parseFloat(closingCash) - totals.expectedCash)}
              </Text>
            </View>
          )}
          <Text style={[styles.fieldLabel, { color: colors.muted, marginTop: 8 }]}>Notas (opcional)</Text>
          <TextInput
            style={[styles.fundInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground, height: 60, textAlignVertical: "top" }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Observaciones del turno..."
            placeholderTextColor={colors.muted}
            multiline
          />
          <View style={styles.closeActions}>
            <TouchableOpacity style={[styles.cancelCloseBtn, { borderColor: colors.border }]} onPress={() => setShowClose(false)}>
              <Text style={[styles.cancelCloseBtnText, { color: colors.muted }]}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmCloseBtn, { backgroundColor: "#DC2626" }]}
              onPress={() => {
                const cash = parseFloat(closingCash) || 0;
                Alert.alert("¿Cerrar turno?", "Se generará el corte de caja en PDF.", [
                  { text: "Cancelar", style: "cancel" },
                  { text: "Cerrar y generar PDF", style: "destructive", onPress: () => onClose(cash, notes) },
                ]);
              }}
            >
              <Text style={styles.confirmCloseBtnText}>🔒 Confirmar cierre</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

// ─── History View ─────────────────────────────────────────────────────────────

function ShiftHistoryItem({ shift, colors, onPrint }: { shift: Shift; colors: ReturnType<typeof useColors>; onPrint: (s: Shift) => void }) {
  const cashTotal = shift.cashSales.reduce((s, x) => s + x.amount, 0);
  const cardTotal = shift.cardSales.reduce((s, x) => s + x.amount, 0);
  const transferTotal = shift.transferSales.reduce((s, x) => s + x.amount, 0);
  const total = cashTotal + cardTotal + transferTotal;
  const expected = shift.openingFund + cashTotal - shift.withdrawals;
  const diff = shift.closingCash !== null ? shift.closingCash - expected : null;

  return (
    <View style={[styles.historyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.historyHeader}>
        <Text style={[styles.historyDate, { color: colors.foreground }]}>
          {new Date(shift.openedAt).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" })}
        </Text>
        <Text style={[styles.historyTotal, { color: colors.primary }]}>{formatPrice(total)}</Text>
      </View>
      <View style={styles.historyStats}>
        <Text style={[styles.historyStat, { color: colors.muted }]}>💵 {formatPrice(cashTotal)}</Text>
        <Text style={[styles.historyStat, { color: colors.muted }]}>💳 {formatPrice(cardTotal)}</Text>
        {diff !== null && (
          <Text style={[styles.historyStat, { color: diff >= 0 ? colors.success : "#DC2626" }]}>
            {diff >= 0 ? "+" : ""}{formatPrice(diff)}
          </Text>
        )}
      </View>
      <TouchableOpacity style={[styles.printBtn, { borderColor: colors.primary }]} onPress={() => onPrint(shift)}>
        <Text style={[styles.printBtnText, { color: colors.primary }]}>🖨️ Ver PDF</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function CashRegisterScreen() {
  const colors = useColors();
  const { activeShift, shiftHistory, isOpen, openShift, closeShift, addWithdrawal, totals } = useCashRegister();
  const [tab, setTab] = useState<"shift" | "history">("shift");

  const handleOpenShift = useCallback(async (fund: number) => {
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await openShift(fund);
  }, [openShift]);

  const handleCloseShift = useCallback(async (cash: number, notes: string) => {
    try {
      const closed = await closeShift(cash, notes);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Generate and share PDF
      const html = generateCortePDF(closed, {
        cashSalesTotal: closed.cashSales.reduce((s, x) => s + x.amount, 0),
        cardSalesTotal: closed.cardSales.reduce((s, x) => s + x.amount, 0),
        transferSalesTotal: closed.transferSales.reduce((s, x) => s + x.amount, 0),
        totalSales: [...closed.cashSales, ...closed.cardSales, ...closed.transferSales].reduce((s, x) => s + x.amount, 0),
        expectedCash: closed.openingFund + closed.cashSales.reduce((s, x) => s + x.amount, 0) - closed.withdrawals,
        difference: closed.closingCash !== null
          ? closed.closingCash - (closed.openingFund + closed.cashSales.reduce((s, x) => s + x.amount, 0) - closed.withdrawals)
          : null,
      });
      if (Platform.OS !== "web") {
        const { uri } = await Print.printToFileAsync({ html });
        await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Corte de caja" });
      } else {
        Alert.alert("✅ Turno cerrado", "El corte de caja fue generado exitosamente");
      }
    } catch (err) {
      Alert.alert("Error", "No se pudo cerrar el turno");
    }
  }, [closeShift]);

  const handlePrintShift = useCallback(async (shift: Shift) => {
    const cashTotal = shift.cashSales.reduce((s, x) => s + x.amount, 0);
    const cardTotal = shift.cardSales.reduce((s, x) => s + x.amount, 0);
    const transferTotal = shift.transferSales.reduce((s, x) => s + x.amount, 0);
    const total = cashTotal + cardTotal + transferTotal;
    const expected = shift.openingFund + cashTotal - shift.withdrawals;
    const html = generateCortePDF(shift, {
      cashSalesTotal: cashTotal, cardSalesTotal: cardTotal, transferSalesTotal: transferTotal,
      totalSales: total, expectedCash: expected,
      difference: shift.closingCash !== null ? shift.closingCash - expected : null,
    });
    if (Platform.OS !== "web") {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Corte de caja" });
    } else {
      Alert.alert("PDF generado", "El corte está listo para compartir");
    }
  }, []);

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: isOpen ? colors.success : "#64748B" }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>{isOpen ? "🔓 Caja abierta" : "🔒 Caja cerrada"}</Text>
            <Text style={styles.headerSubtitle}>
              {isOpen ? `Fondo: ${formatPrice(activeShift!.openingFund)}` : "Abre un turno para comenzar"}
            </Text>
          </View>
          {isOpen && (
            <View style={[styles.liveIndicator, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
              <Text style={styles.liveText}>{formatPrice(totals.totalSales)}</Text>
              <Text style={styles.liveLabel}>ventas</Text>
            </View>
          )}
        </View>
        {/* Tabs */}
        <View style={styles.tabRow}>
          {(["shift", "history"] as const).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.tabBtn, { backgroundColor: tab === t ? "rgba(255,255,255,0.25)" : "transparent" }]}
              onPress={() => setTab(t)}
            >
              <Text style={styles.tabBtnText}>{t === "shift" ? "Turno actual" : `Historial (${shiftHistory.length})`}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Content */}
      {tab === "shift" ? (
        isOpen ? (
          <ActiveShiftView
            shift={activeShift!}
            totals={totals}
            onClose={handleCloseShift}
            onWithdrawal={addWithdrawal}
            colors={colors}
          />
        ) : (
          <OpenShiftView onOpen={handleOpenShift} colors={colors} />
        )
      ) : (
        <FlatList
          data={shiftHistory}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.historyList}
          renderItem={({ item }) => (
            <ShiftHistoryItem shift={item} colors={colors} onPrint={handlePrintShift} />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>📋</Text>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Sin historial</Text>
              <Text style={[styles.emptySubtitle, { color: colors.muted }]}>Los turnos cerrados aparecerán aquí</Text>
            </View>
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12 },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  headerTitle: { fontSize: 20, fontWeight: "800", color: "#fff" },
  headerSubtitle: { fontSize: 12, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  liveIndicator: { alignItems: "center", padding: 8, borderRadius: 10 },
  liveText: { fontSize: 16, fontWeight: "800", color: "#fff" },
  liveLabel: { fontSize: 10, color: "rgba(255,255,255,0.8)" },
  tabRow: { flexDirection: "row", gap: 8 },
  tabBtn: { flex: 1, paddingVertical: 6, borderRadius: 8, alignItems: "center" },
  tabBtnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  scrollContent: { padding: 16, gap: 12, paddingBottom: 40 },
  centerCard: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  shiftEmoji: { fontSize: 56, marginBottom: 12 },
  shiftTitle: { fontSize: 22, fontWeight: "800", marginBottom: 6 },
  shiftSubtitle: { fontSize: 14, textAlign: "center", lineHeight: 20, marginBottom: 24 },
  fundRow: { width: "100%", marginBottom: 20 },
  fundLabel: { fontSize: 13, fontWeight: "600", marginBottom: 6 },
  fundInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 18, fontWeight: "700" },
  openBtn: { paddingHorizontal: 32, paddingVertical: 14, borderRadius: 14, width: "100%", alignItems: "center" },
  openBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  statusBanner: { padding: 10, borderRadius: 10, borderWidth: 1, alignItems: "center" },
  statusBannerText: { fontSize: 13, fontWeight: "600" },
  summaryCard: { borderRadius: 12, borderWidth: 1, padding: 14 },
  cardTitle: { fontSize: 15, fontWeight: "700", marginBottom: 12 },
  summaryRow: { flexDirection: "row", gap: 8 },
  summaryItem: { flex: 1, padding: 10, borderRadius: 10, alignItems: "center" },
  summaryValue: { fontSize: 14, fontWeight: "800" },
  summaryLabel: { fontSize: 11, marginTop: 2 },
  summaryCount: { fontSize: 10, marginTop: 1 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: 8, marginTop: 4, borderTopWidth: 0 },
  totalLabel: { fontSize: 13 },
  totalValue: { fontSize: 14, fontWeight: "700" },
  withdrawRow: { flexDirection: "row", gap: 8 },
  withdrawInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 15 },
  withdrawBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, justifyContent: "center" },
  withdrawBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  withdrawTotal: { fontSize: 12, marginTop: 6, fontWeight: "600" },
  closeBtn: { paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  closeBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  fieldLabel: { fontSize: 12, fontWeight: "600", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  diffPreview: { padding: 10, borderRadius: 8, alignItems: "center", marginBottom: 8 },
  diffText: { fontSize: 15, fontWeight: "700" },
  closeActions: { flexDirection: "row", gap: 10, marginTop: 12 },
  cancelCloseBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, alignItems: "center" },
  cancelCloseBtnText: { fontSize: 14, fontWeight: "600" },
  confirmCloseBtn: { flex: 2, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  confirmCloseBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  historyList: { padding: 16, gap: 10 },
  historyCard: { borderRadius: 12, borderWidth: 1, padding: 12 },
  historyHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  historyDate: { fontSize: 14, fontWeight: "700" },
  historyTotal: { fontSize: 15, fontWeight: "800" },
  historyStats: { flexDirection: "row", gap: 12, marginBottom: 8 },
  historyStat: { fontSize: 12 },
  printBtn: { borderWidth: 1, borderRadius: 8, paddingVertical: 6, alignItems: "center" },
  printBtnText: { fontSize: 13, fontWeight: "600" },
  empty: { alignItems: "center", paddingTop: 60 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: "700", marginBottom: 6 },
  emptySubtitle: { fontSize: 14 },
});
