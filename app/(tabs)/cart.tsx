import React, { useState, useCallback, useMemo } from "react";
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
  TextInput,
} from "react-native";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useCart, type CartItem, type DiscountType } from "@/contexts/CartContext";
import { useCustomers } from "@/contexts/CustomersContext";
import { formatPrice, findProductByBarcode } from "@/lib/data";
import { BarcodeScannerModal } from "@/components/BarcodeScannerModal";
import { printAndShareTicket, generateFolio, type TicketData } from "@/lib/ticket";
import { useSalesHistory } from "@/contexts/SalesHistoryContext";
import { useInvenSyncContext } from "@/contexts/InvenSyncContext";
import { useStockAlerts } from "@/hooks/use-stock-alerts";
import { useCashRegister } from "@/contexts/CashRegisterContext";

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
  const {
    items, itemCount, subtotal, discountTotal, discountedSubtotal, tax, total,
    discount, setGlobalDiscount, setItemDiscount, clearCart, addToCart, selectedCustomerId, setSelectedCustomer
  } = useCart();
  const { customers } = useCustomers();
  const { addSale } = useSalesHistory();
  const { onSaleCompleted, status: syncStatus, isOnline } = useInvenSyncContext();
  const { checkStockLevels } = useStockAlerts();
  const { isOpen: shiftOpen, recordSale: recordCashSale } = useCashRegister();
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>("cash");
  const [showCheckout, setShowCheckout] = useState(false);
  const [saleCompleted, setSaleCompleted] = useState(false);
  const [lastSale, setLastSale] = useState<{ total: number; items: typeof items; folio: string; discount: number } | null>(null);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [continuousScannerVisible, setContinuousScannerVisible] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [discountInput, setDiscountInput] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("percent");
  const [promoCode, setPromoCode] = useState("");
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || null;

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

  const handleConfirmSale = useCallback(async () => {
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const saleItems = [...items];
    const saleTotal = total;
    const saleDiscount = discountTotal;
    const saleSub = discountedSubtotal;
    const saleTax = tax;
    clearCart();
    setShowCheckout(false);
    // Save to history
    const saved = await addSale({
      date: new Date().toISOString(),
      items: saleItems,
      subtotal: saleSub,
      discount: saleDiscount,
      tax: saleTax,
      total: saleTotal,
      paymentMethod: selectedPayment,
    });
    setLastSale({ total: saleTotal, items: saleItems, folio: saved.folio, discount: saleDiscount });
    setSaleCompleted(true);
    // Auto-sync to InvenSync web dashboard
    onSaleCompleted(saved);
    // Record sale in cash register if shift is open
    if (shiftOpen) {
      await recordCashSale({
        id: saved.id,
        folio: saved.folio,
        amount: saleTotal,
        paymentMethod: selectedPayment === "cash" ? "efectivo" : selectedPayment === "card" ? "tarjeta" : "transferencia",
        timestamp: new Date().toISOString(),
      });
    }
    // Check stock levels and fire notifications if needed
    await checkStockLevels();
  }, [total, discountTotal, discountedSubtotal, tax, items, clearCart, addSale, selectedPayment, onSaleCompleted, shiftOpen, recordCashSale, checkStockLevels]);

  const handleShareTicket = useCallback(async () => {
    if (!lastSale) return;
    setIsGeneratingPDF(true);
    const saleSub = Math.round(lastSale.total / 1.16);
    const ticketData: TicketData = {
      folio: lastSale.folio,
      date: new Date(),
      items: lastSale.items,
      subtotal: saleSub,
      discount: lastSale.discount,
      tax: lastSale.total - saleSub,
      total: lastSale.total,
      paymentMethod: PAYMENT_METHODS.find((m) => m.id === selectedPayment)?.label ?? "Efectivo",
      customerName: selectedCustomer?.name,
      customerRFC: selectedCustomer?.rfc,
    };
    await printAndShareTicket(ticketData);
    setIsGeneratingPDF(false);
  }, [lastSale, selectedPayment, selectedCustomer]);

  const handleApplyDiscount = useCallback(() => {
    const val = parseFloat(discountInput);
    if (isNaN(val) || val <= 0) {
      Alert.alert("Valor inválido", "Ingresa un valor mayor a 0.");
      return;
    }
    if (discountType === "percent" && val > 100) {
      Alert.alert("Valor inválido", "El porcentaje no puede ser mayor a 100.");
      return;
    }
    setGlobalDiscount({
      type: discountType,
      value: discountType === "percent" ? val : Math.round(val * 100), // convert pesos to centavos
      code: promoCode.trim() || undefined,
    });
    setShowDiscountModal(false);
    setDiscountInput("");
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [discountInput, discountType, promoCode, setGlobalDiscount]);

  const handleSelectCustomer = useCallback((customerId: string | null) => {
    setSelectedCustomer(customerId);
    setShowCustomerModal(false);
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [setSelectedCustomer]);

  const handleRemoveDiscount = useCallback(() => {
    setGlobalDiscount(null);
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [setGlobalDiscount]);

  const handleRequestInvoice = useCallback(() => {
    setShowCheckout(false);
    router.push("/invoice" as any);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: CartItem }) => <CartItemRow item={item} />,
    []
  );

  if (saleCompleted && lastSale) {
    return (
      <ScreenContainer>
        <View style={styles.successContainer}>
          <Text style={styles.successEmoji}>✅</Text>
          <Text style={[styles.successTitle, { color: colors.success }]}>¡Venta completada!</Text>
          <Text style={[styles.successFolio, { color: colors.muted }]}>Folio: {lastSale.folio}</Text>
          <Text style={[styles.successAmount, { color: colors.foreground }]}>
            {formatPrice(lastSale.total)}
          </Text>
          {lastSale.discount > 0 && (
            <Text style={[styles.successDiscount, { color: colors.success }]}>
              Descuento aplicado: -{formatPrice(lastSale.discount)}
            </Text>
          )}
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

            {/* Customer selector */}
            <TouchableOpacity
              style={[styles.customerBtn, { borderColor: colors.primary, backgroundColor: selectedCustomer ? colors.primary + "12" : "transparent" }]}
              onPress={() => setShowCustomerModal(true)}
            >
              <Text style={[styles.customerBtnText, { color: selectedCustomer ? colors.primary : colors.muted }]}>
                {selectedCustomer ? `👤 ${selectedCustomer.name}` : "👤 Seleccionar cliente (opcional)"}
              </Text>
            </TouchableOpacity>

            {/* Discount row */}
            {discountTotal > 0 ? (
              <View style={styles.summaryRow}>
                <View style={styles.discountLabelRow}>
                  <Text style={[styles.summaryLabel, { color: colors.success }]}>
                    {discount?.code ? `🏷️ ${discount.code}` : "🏷️ Descuento"}
                    {discount?.type === "percent" ? ` (${discount.value}%)` : ""}
                  </Text>
                  <TouchableOpacity onPress={handleRemoveDiscount} style={styles.removeDiscountBtn}>
                    <Text style={[styles.removeDiscountText, { color: colors.error }]}>✕</Text>
                  </TouchableOpacity>
                </View>
                <Text style={[styles.summaryValue, { color: colors.success }]}>-{formatPrice(discountTotal)}</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.addDiscountBtn, { borderColor: colors.success }]}
                onPress={() => setShowDiscountModal(true)}
              >
                <Text style={[styles.addDiscountText, { color: colors.success }]}>🏷️ Agregar descuento</Text>
              </TouchableOpacity>
            )}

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

      {/* Discount Modal */}
      <Modal visible={showDiscountModal} transparent animationType="slide" onRequestClose={() => setShowDiscountModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Agregar descuento</Text>

            {/* Discount type selector */}
            <View style={styles.discountTypeRow}>
              <TouchableOpacity
                style={[styles.discountTypeBtn, discountType === "percent" && { backgroundColor: colors.success }]}
                onPress={() => setDiscountType("percent")}
              >
                <Text style={[styles.discountTypeBtnText, { color: discountType === "percent" ? "#FFF" : colors.foreground }]}>% Porcentaje</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.discountTypeBtn, discountType === "amount" && { backgroundColor: colors.success }]}
                onPress={() => setDiscountType("amount")}
              >
                <Text style={[styles.discountTypeBtnText, { color: discountType === "amount" ? "#FFF" : colors.foreground }]}>$ Monto fijo</Text>
              </TouchableOpacity>
            </View>

            {/* Value input */}
            <View style={[styles.discountInputRow, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Text style={[styles.discountInputPrefix, { color: colors.muted }]}>
                {discountType === "percent" ? "%" : "$"}
              </Text>
              <TextInput
                style={[styles.discountInput, { color: colors.foreground }]}
                value={discountInput}
                onChangeText={setDiscountInput}
                keyboardType="decimal-pad"
                placeholder={discountType === "percent" ? "Ej: 10" : "Ej: 50.00"}
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                autoFocus
              />
            </View>

            {/* Promo code (optional) */}
            <TextInput
              style={[styles.promoCodeInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
              value={promoCode}
              onChangeText={setPromoCode}
              placeholder="Código de promoción (opcional)"
              placeholderTextColor={colors.muted}
              autoCapitalize="characters"
              returnKeyType="done"
            />

            {/* Preview */}
            {discountInput.length > 0 && !isNaN(parseFloat(discountInput)) && (
              <View style={[styles.discountPreview, { backgroundColor: colors.success + "18" }]}>
                <Text style={[styles.discountPreviewText, { color: colors.success }]}>
                  Descuento: -{discountType === "percent"
                    ? formatPrice(Math.round(subtotal * (parseFloat(discountInput) / 100)))
                    : formatPrice(Math.round(parseFloat(discountInput) * 100))}
                </Text>
              </View>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: colors.success }]}
                onPress={handleApplyDiscount}
              >
                <Text style={styles.modalConfirmText}>✓ Aplicar descuento</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: colors.border }]}
                onPress={() => { setShowDiscountModal(false); setDiscountInput(""); }}
              >
                <Text style={[styles.modalCancelText, { color: colors.muted }]}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Customer Selector Modal */}
      <Modal visible={showCustomerModal} transparent animationType="slide" onRequestClose={() => setShowCustomerModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Seleccionar cliente</Text>
            <ScrollView showsVerticalScrollIndicator={false} style={styles.customerList}>
              <TouchableOpacity
                style={[styles.customerItem, { backgroundColor: !selectedCustomer ? colors.primary + "20" : "transparent" }]}
                onPress={() => handleSelectCustomer(null)}
              >
                <Text style={[styles.customerItemName, { color: !selectedCustomer ? colors.primary : colors.foreground }]}>
                  ✕ Sin cliente (público en general)
                </Text>
              </TouchableOpacity>
              {customers.map((customer) => (
                <TouchableOpacity
                  key={customer.id}
                  style={[styles.customerItem, { backgroundColor: selectedCustomer?.id === customer.id ? colors.primary + "20" : "transparent" }]}
                  onPress={() => handleSelectCustomer(customer.id)}
                >
                  <View style={styles.customerItemContent}>
                    <Text style={[styles.customerItemName, { color: selectedCustomer?.id === customer.id ? colors.primary : colors.foreground }]}>
                      {customer.name}
                    </Text>
                    <Text style={[styles.customerItemRFC, { color: colors.muted }]}>RFC: {customer.rfc}</Text>
                  </View>
                  {selectedCustomer?.id === customer.id && (
                    <Text style={[styles.customerItemCheck, { color: colors.primary }]}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={[styles.modalCancelBtn, { borderColor: colors.border }]}
              onPress={() => setShowCustomerModal(false)}
            >
              <Text style={[styles.modalCancelText, { color: colors.muted }]}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Checkout Modal */}
      <Modal visible={showCheckout} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Confirmar venta</Text>

            <View style={[styles.modalAmountBox, { backgroundColor: colors.background }]}>
              <Text style={[styles.modalAmountLabel, { color: colors.muted }]}>Total a cobrar</Text>
              <Text style={[styles.modalAmount, { color: colors.primary }]}>{formatPrice(total)}</Text>
              {discountTotal > 0 && (
                <Text style={[styles.modalItemCount, { color: colors.success }]}>
                  Descuento: -{formatPrice(discountTotal)}
                </Text>
              )}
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
  customerBtn: {
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  customerBtnText: {
    fontSize: 14,
    fontWeight: "600",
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
  customerList: {
    maxHeight: 400,
  },
  customerItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 10,
    marginBottom: 8,
    justifyContent: "space-between",
  },
  customerItemContent: {
    flex: 1,
  },
  customerItemName: {
    fontSize: 14,
    fontWeight: "600",
  },
  customerItemRFC: {
    fontSize: 12,
    marginTop: 2,
  },
  customerItemCheck: {
    fontSize: 18,
    fontWeight: "700",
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
  successDiscount: {
    fontSize: 14,
    fontWeight: "600",
  },
  // Discount UI
  addDiscountBtn: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  addDiscountText: {
    fontSize: 14,
    fontWeight: "700",
  },
  discountLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  removeDiscountBtn: {
    paddingHorizontal: 4,
  },
  removeDiscountText: {
    fontSize: 14,
    fontWeight: "700",
  },
  discountTypeRow: {
    flexDirection: "row",
    gap: 10,
  },
  discountTypeBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.05)",
  },
  discountTypeBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
  discountInputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 4,
    gap: 8,
  },
  discountInputPrefix: {
    fontSize: 20,
    fontWeight: "800",
    width: 20,
    textAlign: "center",
  },
  discountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: "800",
    paddingVertical: 10,
  },
  promoCodeInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  discountPreview: {
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
  },
  discountPreviewText: {
    fontSize: 16,
    fontWeight: "800",
  },
});
