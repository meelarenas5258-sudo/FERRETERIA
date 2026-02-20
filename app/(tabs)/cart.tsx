import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  Modal,
  ScrollView,
  Alert,
  Platform,
} from "react-native";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useCart, type CartItem } from "@/contexts/CartContext";
import { formatPrice, findProductByBarcode } from "@/lib/data";
import { BarcodeScannerModal } from "@/components/BarcodeScannerModal";
import { printAndShareTicket, generateFolio, type TicketData } from "@/lib/ticket";

const PAYMENT_METHODS = [
  { id: "cash", label: "Efectivo", icon: "💵" },
  { id: "card", label: "Tarjeta", icon: "💳" },
  { id: "transfer", label: "Transferencia", icon: "📱" },
] as const;

type PaymentMethod = (typeof PAYMENT_METHODS)[number]["id"];

function CartItemRow({ item }: { item: CartItem }) {
  const colors = useColors();
  const { updateQuantity, removeFromCart } = useCart();

  const handleDecrease = useCallback(() => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateQuantity(item.product.id, item.quantity - 1);
  }, [item, updateQuantity]);

  const handleIncrease = useCallback(() => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateQuantity(item.product.id, item.quantity + 1);
  }, [item, updateQuantity]);

  const handleRemove = useCallback(() => {
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    removeFromCart(item.product.id);
  }, [item, removeFromCart]);

  const lineTotal = item.product.price * item.quantity;

  return (
    <View style={[styles.cartRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.productEmoji, { backgroundColor: colors.background }]}>
        <Text style={{ fontSize: 28 }}>
          {item.product.category === "Plomería" ? "🔧" :
           item.product.category === "Cobre" ? "🔩" :
           item.product.category === "PVC" ? "🪠" :
           item.product.category === "Gas" ? "🔥" :
           item.product.category === "Eléctrico" ? "⚡" :
           item.product.category === "Herramientas" ? "🛠️" : "🔨"}
        </Text>
      </View>

      <View style={styles.cartRowInfo}>
        <Text style={[styles.cartItemName, { color: colors.foreground }]} numberOfLines={2}>
          {item.product.name}
        </Text>
        <Text style={[styles.cartItemCategory, { color: colors.muted }]}>
          {item.product.category}{item.product.size ? ` · ${item.product.size}` : ""}
        </Text>
        <Text style={[styles.cartItemUnitPrice, { color: colors.muted }]}>
          {formatPrice(item.product.price)} c/u
        </Text>
      </View>

      <View style={styles.cartRowRight}>
        <Text style={[styles.cartItemTotal, { color: colors.primary }]}>
          {formatPrice(lineTotal)}
        </Text>

        <View style={styles.qtyControls}>
          <Pressable
            style={({ pressed }) => [
              styles.qtyBtn,
              { backgroundColor: colors.background, borderColor: colors.border },
              pressed && { opacity: 0.7 },
            ]}
            onPress={handleDecrease}
          >
            <Text style={[styles.qtyBtnText, { color: colors.foreground }]}>−</Text>
          </Pressable>
          <Text style={[styles.qtyValue, { color: colors.foreground }]}>{item.quantity}</Text>
          <Pressable
            style={({ pressed }) => [
              styles.qtyBtn,
              { backgroundColor: colors.primary },
              pressed && { opacity: 0.7 },
            ]}
            onPress={handleIncrease}
          >
            <Text style={[styles.qtyBtnText, { color: "#FFFFFF" }]}>+</Text>
          </Pressable>
        </View>

        <TouchableOpacity onPress={handleRemove} style={styles.removeBtn}>
          <Text style={[styles.removeBtnText, { color: colors.error }]}>Eliminar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function CartScreen() {
  const colors = useColors();
  const { items, itemCount, subtotal, tax, total, clearCart, addToCart } = useCart();
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>("cash");
  const [showCheckout, setShowCheckout] = useState(false);
  const [saleCompleted, setSaleCompleted] = useState(false);
  const [lastSaleTotal, setLastSaleTotal] = useState(0);
  const [lastSaleItems, setLastSaleItems] = useState<typeof items>([]);
  const [lastFolio, setLastFolio] = useState("");
  const [scannerVisible, setScannerVisible] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const [continuousScannerVisible, setContinuousScannerVisible] = useState(false);

  const handleBarcodeScanned = useCallback((barcode: string) => {
    setScannerVisible(false);
    const found = findProductByBarcode(barcode);
    if (found) {
      if (found.stock === 0) {
        Alert.alert("Sin stock", `"${found.name}" no tiene stock disponible.`);
        return;
      }
      addToCart(found);
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Alert.alert(
        "✅ Producto agregado",
        `${found.name}\n${formatPrice(found.price)}`,
        [
          { text: "Seguir escaneando", onPress: () => setScannerVisible(true) },
          { text: "Listo" },
        ]
      );
    } else {
      Alert.alert(
        "Producto no encontrado",
        `Código: ${barcode}\n\nEste producto no está en el catálogo.`,
        [
          { text: "Escanear otro", onPress: () => setScannerVisible(true) },
          { text: "Cancelar", style: "cancel" },
        ]
      );
    }
  }, [addToCart]);

  const handleBatchScanned = useCallback((barcodes: string[]) => {
    setContinuousScannerVisible(false);
    let added = 0;
    let notFound = 0;
    let noStock = 0;
    barcodes.forEach((barcode) => {
      const found = findProductByBarcode(barcode);
      if (!found) { notFound++; return; }
      if (found.stock === 0) { noStock++; return; }
      addToCart(found);
      added++;
    });
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    const lines: string[] = [];
    if (added > 0) lines.push(`✅ ${added} producto${added !== 1 ? "s" : ""} agregado${added !== 1 ? "s" : ""}`);
    if (noStock > 0) lines.push(`⚠️ ${noStock} sin stock`);
    if (notFound > 0) lines.push(`❌ ${notFound} no encontrado${notFound !== 1 ? "s" : ""}`);
    Alert.alert("Escaneo completado", lines.join("\n"));
  }, [addToCart]);

  const handleCheckout = useCallback(() => {
    if (items.length === 0) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowCheckout(true);
  }, [items]);

  const handleConfirmSale = useCallback(() => {
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const folio = generateFolio();
    setLastSaleTotal(total);
    setLastSaleItems([...items]);
    setLastFolio(folio);
    clearCart();
    setShowCheckout(false);
    setSaleCompleted(true);
  }, [total, items, clearCart]);

  const handleShareTicket = useCallback(async () => {
    setIsGeneratingPDF(true);
    const ticketData: TicketData = {
      folio: lastFolio,
      date: new Date(),
      items: lastSaleItems,
      subtotal: Math.round(lastSaleTotal / 1.16),
      tax: lastSaleTotal - Math.round(lastSaleTotal / 1.16),
      total: lastSaleTotal,
      paymentMethod: PAYMENT_METHODS.find((m) => m.id === selectedPayment)?.label ?? "Efectivo",
    };
    await printAndShareTicket(ticketData);
    setIsGeneratingPDF(false);
  }, [lastFolio, lastSaleItems, lastSaleTotal, selectedPayment]);

  const handleRequestInvoice = useCallback(() => {
    setShowCheckout(false);
    router.push("/invoice" as any);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: CartItem }) => <CartItemRow item={item} />,
    []
  );

  if (saleCompleted) {
    return (
      <ScreenContainer>
        <View style={styles.successContainer}>
          <Text style={styles.successEmoji}>✅</Text>
          <Text style={[styles.successTitle, { color: colors.success }]}>¡Venta completada!</Text>
          <Text style={[styles.successFolio, { color: colors.muted }]}>Folio: {lastFolio}</Text>
          <Text style={[styles.successAmount, { color: colors.foreground }]}>
            {formatPrice(lastSaleTotal)}
          </Text>
          <Text style={[styles.successMethod, { color: colors.muted }]}>
            Pago con {PAYMENT_METHODS.find((m) => m.id === selectedPayment)?.label}
          </Text>
          <View style={styles.successActions}>
            {/* PDF Ticket Button */}
            <TouchableOpacity
              style={[styles.ticketBtn, { backgroundColor: colors.accent }]}
              onPress={handleShareTicket}
              disabled={isGeneratingPDF}
            >
              <Text style={styles.ticketBtnText}>
                {isGeneratingPDF ? "⏳ Generando PDF..." : "🧾 Compartir ticket PDF"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.successBtn, { backgroundColor: colors.primary }]}
              onPress={() => setSaleCompleted(false)}
            >
              <Text style={styles.successBtnText}>Nueva venta</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.successBtnOutline, { borderColor: colors.primary }]}
              onPress={() => {
                setSaleCompleted(false);
                router.push("/invoice" as any);
              }}
            >
              <Text style={[styles.successBtnOutlineText, { color: colors.primary }]}>
                Solicitar factura CFDI
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer containerClassName="bg-background">
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Carrito de Venta</Text>
          {itemCount > 0 && (
            <Text style={styles.headerCount}>{itemCount} producto{itemCount !== 1 ? "s" : ""}</Text>
          )}
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.scanHeaderBtn}
            onPress={() => setScannerVisible(true)}
          >
            <Text style={styles.scanHeaderBtnText}>📷</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.scanHeaderBtn, { backgroundColor: "rgba(255,255,255,0.35)" }]}
            onPress={() => setContinuousScannerVisible(true)}
          >
            <Text style={styles.scanHeaderBtnText}>📦</Text>
          </TouchableOpacity>
          {itemCount > 0 && (
            <TouchableOpacity onPress={() => {
              Alert.alert("Limpiar carrito", "¿Deseas eliminar todos los productos?", [
                { text: "Cancelar", style: "cancel" },
                { text: "Limpiar", style: "destructive", onPress: clearCart },
              ]);
            }}>
              <Text style={styles.clearCartText}>Limpiar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyCart}>
          <Text style={styles.emptyEmoji}>🛒</Text>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Carrito vacío</Text>
          <Text style={[styles.emptySubtitle, { color: colors.muted }]}>
            Agrega productos desde el catálogo o escanea un código de barras
          </Text>
          <TouchableOpacity
            style={[styles.scanEmptyBtn, { backgroundColor: colors.accent }]}
            onPress={() => setScannerVisible(true)}
          >
            <Text style={[styles.goShopBtnText, { color: "#FFFFFF" }]}>📷 Escanear código de barras</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.goShopBtn, { borderColor: colors.primary, borderWidth: 2 }]}
            onPress={() => router.push("/" as any)}
          >
            <Text style={[styles.goShopBtnText, { color: colors.primary }]}>Ver catálogo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            renderItem={renderItem}
            keyExtractor={(item) => item.product.id.toString()}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />

          {/* Summary footer */}
          <View style={[styles.summary, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Subtotal</Text>
              <Text style={[styles.summaryValue, { color: colors.foreground }]}>{formatPrice(subtotal)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>IVA (16%)</Text>
              <Text style={[styles.summaryValue, { color: colors.foreground }]}>{formatPrice(tax)}</Text>
            </View>
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={[styles.totalLabel, { color: colors.foreground }]}>Total</Text>
              <Text style={[styles.totalValue, { color: colors.primary }]}>{formatPrice(total)}</Text>
            </View>

            <TouchableOpacity
              style={[styles.checkoutBtn, { backgroundColor: colors.primary }]}
              onPress={handleCheckout}
            >
              <Text style={styles.checkoutBtnText}>💳 Cobrar {formatPrice(total)}</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Checkout Modal */}
      <Modal visible={showCheckout} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Confirmar venta</Text>

            <View style={[styles.modalAmountBox, { backgroundColor: colors.background }]}>
              <Text style={[styles.modalAmountLabel, { color: colors.muted }]}>Total a cobrar</Text>
              <Text style={[styles.modalAmount, { color: colors.primary }]}>{formatPrice(total)}</Text>
              <Text style={[styles.modalItemCount, { color: colors.muted }]}>
                {itemCount} producto{itemCount !== 1 ? "s" : ""}
              </Text>
            </View>

            <Text style={[styles.paymentTitle, { color: colors.foreground }]}>Método de pago</Text>
            <View style={styles.paymentMethods}>
              {PAYMENT_METHODS.map((method) => (
                <TouchableOpacity
                  key={method.id}
                  style={[
                    styles.paymentMethod,
                    {
                      backgroundColor: selectedPayment === method.id ? colors.primary : colors.background,
                      borderColor: selectedPayment === method.id ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setSelectedPayment(method.id)}
                >
                  <Text style={styles.paymentIcon}>{method.icon}</Text>
                  <Text style={[
                    styles.paymentLabel,
                    { color: selectedPayment === method.id ? "#FFFFFF" : colors.foreground },
                  ]}>
                    {method.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: colors.success }]}
                onPress={handleConfirmSale}
              >
                <Text style={styles.modalConfirmText}>✓ Confirmar venta</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalInvoiceBtn, { borderColor: colors.primary }]}
                onPress={handleRequestInvoice}
              >
                <Text style={[styles.modalInvoiceText, { color: colors.primary }]}>
                  📄 Solicitar factura CFDI
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowCheckout(false)}
              >
                <Text style={[styles.modalCancelText, { color: colors.muted }]}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Barcode Scanner Modal (single) */}
      <BarcodeScannerModal
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onScanned={handleBarcodeScanned}
        title="Agregar al carrito"
        subtitle="Escanea el código de barras del producto"
      />

      {/* Continuous Barcode Scanner Modal */}
      <BarcodeScannerModal
        visible={continuousScannerVisible}
        onClose={() => setContinuousScannerVisible(false)}
        onScanned={handleBarcodeScanned}
        continuous
        onBatchScanned={handleBatchScanned}
        title="Escaneo rápido múltiple"
        subtitle="Escanea varios productos y agrégalos todos al carrito"
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerLeft: {
    flex: 1,
    gap: 2,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  headerCount: {
    fontSize: 12,
    color: "rgba(255,255,255,0.75)",
    fontWeight: "500",
  },
  scanHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  scanHeaderBtnText: {
    fontSize: 18,
  },
  scanEmptyBtn: {
    marginTop: 4,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
  },
  clearCartText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    fontWeight: "600",
  },
  listContent: {
    padding: 12,
    gap: 10,
  },
  cartRow: {
    flexDirection: "row",
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    alignItems: "flex-start",
  },
  productEmoji: {
    width: 52,
    height: 52,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cartRowInfo: {
    flex: 1,
    gap: 2,
  },
  cartItemName: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  cartItemCategory: {
    fontSize: 11,
    fontWeight: "500",
  },
  cartItemUnitPrice: {
    fontSize: 11,
  },
  cartRowRight: {
    alignItems: "flex-end",
    gap: 6,
  },
  cartItemTotal: {
    fontSize: 15,
    fontWeight: "800",
  },
  qtyControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnText: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 20,
  },
  qtyValue: {
    fontSize: 15,
    fontWeight: "700",
    minWidth: 24,
    textAlign: "center",
  },
  removeBtn: {
    paddingVertical: 2,
  },
  removeBtnText: {
    fontSize: 11,
    fontWeight: "600",
  },
  summary: {
    padding: 16,
    borderTopWidth: 1,
    gap: 8,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  totalRow: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.08)",
  },
  totalLabel: {
    fontSize: 17,
    fontWeight: "700",
  },
  totalValue: {
    fontSize: 22,
    fontWeight: "800",
  },
  checkoutBtn: {
    marginTop: 8,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  checkoutBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  emptyCart: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 32,
  },
  emptyEmoji: {
    fontSize: 64,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "700",
  },
  emptySubtitle: {
    fontSize: 15,
    textAlign: "center",
  },
  goShopBtn: {
    marginTop: 8,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
  },
  goShopBtnText: {
    fontSize: 16,
    fontWeight: "700",
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },
  modalAmountBox: {
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    gap: 4,
  },
  modalAmountLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  modalAmount: {
    fontSize: 36,
    fontWeight: "900",
  },
  modalItemCount: {
    fontSize: 13,
  },
  paymentTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  paymentMethods: {
    flexDirection: "row",
    gap: 10,
  },
  paymentMethod: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 2,
    paddingVertical: 12,
    alignItems: "center",
    gap: 4,
  },
  paymentIcon: {
    fontSize: 24,
  },
  paymentLabel: {
    fontSize: 12,
    fontWeight: "700",
  },
  modalActions: {
    gap: 10,
  },
  modalConfirmBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  modalConfirmText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  modalInvoiceBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 2,
  },
  modalInvoiceText: {
    fontSize: 15,
    fontWeight: "700",
  },
  modalCancelBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: "600",
  },
  // Success
  successContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 32,
  },
  successEmoji: {
    fontSize: 72,
  },
  successTitle: {
    fontSize: 26,
    fontWeight: "800",
  },
  successFolio: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 1,
    fontFamily: "monospace",
  },
  ticketBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  ticketBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  successAmount: {
    fontSize: 42,
    fontWeight: "900",
  },
  successMethod: {
    fontSize: 16,
  },
  successActions: {
    width: "100%",
    gap: 12,
    marginTop: 16,
  },
  successBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  successBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  successBtnOutline: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 2,
  },
  successBtnOutlineText: {
    fontSize: 15,
    fontWeight: "700",
  },
});
