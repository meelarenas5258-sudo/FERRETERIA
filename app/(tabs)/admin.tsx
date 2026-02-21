import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Alert,
  Platform,
} from "react-native";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { SAMPLE_PRODUCTS, CATEGORIES, formatPrice, findProductByBarcode } from "@/lib/data";
import type { Product } from "@/contexts/CartContext";
import { BarcodeScannerModal } from "@/components/BarcodeScannerModal";
import { useStockAlerts } from "@/hooks/use-stock-alerts";
import { exportInventoryCSV, parseInventoryCSV } from "@/lib/csv";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";

const PRODUCTS_STORAGE_KEY = "@ferreteria_pos_products";

function useProducts() {
  const [products, setProducts] = useState<Product[]>(SAMPLE_PRODUCTS);
  const [isLoaded, setIsLoaded] = useState(false);

  React.useEffect(() => {
    AsyncStorage.getItem(PRODUCTS_STORAGE_KEY).then((data) => {
      if (data) {
        try {
          setProducts(JSON.parse(data));
        } catch {
          setProducts(SAMPLE_PRODUCTS);
        }
      }
      setIsLoaded(true);
    });
  }, []);

  const saveProducts = useCallback(async (updated: Product[]) => {
    setProducts(updated);
    await AsyncStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updated));
  }, []);

  return { products, saveProducts, isLoaded };
}

const CATEGORY_OPTIONS = CATEGORIES.filter((c) => c !== "Todos");

interface ProductFormData {
  name: string;
  category: string;
  type: string;
  size: string;
  price: string;
  stock: string;
  description: string;
  barcode: string;
}

const EMPTY_FORM: ProductFormData = {
  name: "",
  category: "Plomería",
  type: "",
  size: "",
  price: "",
  stock: "",
  description: "",
  barcode: "",
};

export default function AdminScreen() {
  const colors = useColors();
  const { products, saveProducts } = useProducts();
  const { getLowStockProducts, setThreshold, getThreshold, requestPermission } = useStockAlerts();
  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormData>(EMPTY_FORM);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const handleExportCSV = useCallback(async () => {
    setIsExporting(true);
    try {
      const result = await exportInventoryCSV(products);
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Alert.alert(
        "✅ Exportación exitosa",
        `Se exportaron ${result.count} productos.\nArchivo: ${result.filename}`,
        [{ text: "OK" }]
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error desconocido";
      Alert.alert("Error al exportar", message);
    } finally {
      setIsExporting(false);
    }
  }, [products]);

  const handleImportCSV = useCallback(async () => {
    setIsImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["text/csv", "text/comma-separated-values", "application/csv", "*/*"],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]) {
        setIsImporting(false);
        return;
      }

      const file = result.assets[0];
      const content = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      // Remove BOM if present
      const cleanContent = content.replace(/^\uFEFF/, "");
      const imported = parseInventoryCSV(cleanContent);

      if (imported.length === 0) {
        Alert.alert("Sin datos", "No se encontraron productos válidos en el archivo CSV.");
        setIsImporting(false);
        return;
      }

      Alert.alert(
        `📥 Importar ${imported.length} productos`,
        "¿Deseas agregar estos productos al catálogo? Los productos existentes no serán modificados.",
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Importar",
            onPress: async () => {
              const maxId = products.reduce((max, p) => Math.max(max, p.id), 0);
              const newProducts = imported
                .filter((imp) => imp.name)
                .map((imp, idx) => ({
                  id: maxId + idx + 1,
                  name: imp.name ?? "",
                  category: imp.category ?? "General",
                  type: imp.type,
                  size: imp.size,
                  price: imp.price ?? 0,
                  stock: imp.stock ?? 0,
                  description: imp.description,
                  barcode: imp.barcode,
                } as Product));

              await saveProducts([...products, ...newProducts]);
              if (Platform.OS !== "web") {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }
              Alert.alert("✅ Importación exitosa", `Se agregaron ${newProducts.length} productos al catálogo.`);
            },
          },
        ]
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error desconocido";
      Alert.alert("Error al importar", message);
    } finally {
      setIsImporting(false);
    }
  }, [products, saveProducts]);

  const handleAdminBarcodeScanned = useCallback((barcode: string) => {
    setShowBarcodeScanner(false);
    // Check if product already exists
    const existing = findProductByBarcode(barcode);
    if (existing) {
      Alert.alert(
        "⚠️ Código ya registrado",
        `Este código ya pertenece a:\n"${existing.name}"\n\n¿Deseas usarlo de todas formas?`,
        [
          { text: "Cancelar", style: "cancel" },
          { text: "Usar de todas formas", onPress: () => setForm((f) => ({ ...f, barcode })) },
        ]
      );
    } else {
      setForm((f) => ({ ...f, barcode }));
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }
  }, []);

  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const q = searchQuery.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.type && p.type.toLowerCase().includes(q))
    );
  }, [products, searchQuery]);

  const openAddForm = useCallback(() => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  }, []);

  const openEditForm = useCallback((product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      category: product.category,
      type: product.type ?? "",
      size: product.size ?? "",
      price: (product.price / 100).toFixed(2),
      stock: product.stock.toString(),
      description: product.description ?? "",
      barcode: product.barcode ?? "",
    });
    setShowForm(true);
  }, []);

  const handleSave = useCallback(async () => {
    if (!form.name.trim()) {
      Alert.alert("Error", "El nombre del producto es requerido");
      return;
    }
    const priceNum = parseFloat(form.price) * 100;
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert("Error", "Ingresa un precio válido");
      return;
    }
    const stockNum = parseInt(form.stock, 10);
    if (isNaN(stockNum) || stockNum < 0) {
      Alert.alert("Error", "Ingresa un stock válido (número entero)");
      return;
    }

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    if (editingProduct) {
      const updated = products.map((p) =>
        p.id === editingProduct.id
          ? {
              ...p,
              name: form.name.trim(),
              category: form.category,
              type: form.type.trim() || undefined,
              size: form.size.trim() || undefined,
              price: Math.round(priceNum),
              stock: stockNum,
              description: form.description.trim() || undefined,
            }
          : p
      );
      await saveProducts(updated);
    } else {
      const maxId = Math.max(...products.map((p) => p.id), 0);
      const newProduct: Product = {
        id: maxId + 1,
        name: form.name.trim(),
        category: form.category,
        type: form.type.trim() || undefined,
        size: form.size.trim() || undefined,
        price: Math.round(priceNum),
        stock: stockNum,
        description: form.description.trim() || undefined,
        barcode: `FERR${String(maxId + 1).padStart(6, "0")}`,
      };
      await saveProducts([...products, newProduct]);
    }
    setShowForm(false);
  }, [form, editingProduct, products, saveProducts]);

  const handleDelete = useCallback(async (product: Product) => {
    Alert.alert(
      "Eliminar producto",
      `¿Deseas eliminar "${product.name}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            const updated = products.filter((p) => p.id !== product.id);
            await saveProducts(updated);
          },
        },
      ]
    );
  }, [products, saveProducts]);

  const handleStockUpdate = useCallback(async (product: Product, delta: number) => {
    const newStock = Math.max(0, product.stock + delta);
    const updated = products.map((p) =>
      p.id === product.id ? { ...p, stock: newStock } : p
    );
    await saveProducts(updated);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [products, saveProducts]);

  const renderProduct = useCallback(({ item }: { item: Product }) => {
    const isLowStock = item.stock > 0 && item.stock <= 5;
    const isOutOfStock = item.stock === 0;

    return (
      <View style={[styles.productRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.productEmoji, { backgroundColor: colors.background }]}>
          <Text style={{ fontSize: 24 }}>
            {item.category === "Plomería" ? "🔧" :
             item.category === "Cobre" ? "🔩" :
             item.category === "PVC" ? "🪠" :
             item.category === "Gas" ? "🔥" :
             item.category === "Eléctrico" ? "⚡" :
             item.category === "Herramientas" ? "🛠️" : "🔨"}
          </Text>
        </View>

        <View style={styles.productInfo}>
          <Text style={[styles.productName, { color: colors.foreground }]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={[styles.productMeta, { color: colors.muted }]}>
            {item.category}{item.size ? ` · ${item.size}` : ""}
          </Text>
          <Text style={[styles.productPrice, { color: colors.primary }]}>
            {formatPrice(item.price)}
          </Text>
        </View>

        <View style={styles.productActions}>
          {/* Stock controls */}
          <View style={styles.stockControls}>
            <TouchableOpacity
              style={[styles.stockBtn, { borderColor: colors.border }]}
              onPress={() => handleStockUpdate(item, -1)}
            >
              <Text style={[styles.stockBtnText, { color: colors.foreground }]}>−</Text>
            </TouchableOpacity>
            <Text style={[
              styles.stockValue,
              { color: isOutOfStock ? colors.error : isLowStock ? colors.warning : colors.success }
            ]}>
              {item.stock}
            </Text>
            <TouchableOpacity
              style={[styles.stockBtn, { backgroundColor: colors.primary }]}
              onPress={() => handleStockUpdate(item, 1)}
            >
              <Text style={[styles.stockBtnText, { color: "#FFFFFF" }]}>+</Text>
            </TouchableOpacity>
          </View>

          {/* Edit/Delete */}
          <View style={styles.editDeleteRow}>
            <TouchableOpacity
              style={[styles.editBtn, { borderColor: colors.primary }]}
              onPress={() => openEditForm(item)}
            >
              <Text style={[styles.editBtnText, { color: colors.primary }]}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.deleteBtn, { borderColor: colors.error }]}
              onPress={() => handleDelete(item)}
            >
              <Text style={[styles.deleteBtnText, { color: colors.error }]}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }, [colors, handleStockUpdate, openEditForm, handleDelete]);

  // Stats
  const totalProducts = products.length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;

  return (
    <ScreenContainer containerClassName="bg-background">
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <Text style={styles.headerTitle}>Panel de Administración</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.headerIconBtn, { backgroundColor: "rgba(255,255,255,0.2)" }]}
            onPress={handleImportCSV}
            disabled={isImporting}
          >
            <Text style={styles.headerIconBtnText}>{isImporting ? "⏳" : "📥"}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.headerIconBtn, { backgroundColor: "rgba(255,255,255,0.2)" }]}
            onPress={handleExportCSV}
            disabled={isExporting}
          >
            <Text style={styles.headerIconBtnText}>{isExporting ? "⏳" : "📤"}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={openAddForm}
          >
            <Text style={styles.addBtnText}>+ Producto</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Low stock alert banner */}
      {getLowStockProducts().length > 0 && (
        <TouchableOpacity
          style={[styles.alertBanner, { backgroundColor: colors.warning + "20", borderColor: colors.warning }]}
          onPress={() => {
            requestPermission();
            Alert.alert(
              `⚠️ ${getLowStockProducts().length} productos con stock bajo`,
              getLowStockProducts().map((p) => `• ${p.name}: ${p.stock ?? 0} uds`).join("\n"),
              [{ text: "OK" }]
            );
          }}
        >
          <Text style={[styles.alertBannerText, { color: colors.warning }]}>
            ⚠️ {getLowStockProducts().length} productos con stock bajo — Toca para ver
          </Text>
        </TouchableOpacity>
      )}

      {/* Stats */}
      <View style={[styles.statsRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{totalProducts}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Productos</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.warning }]}>{lowStockCount}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Stock bajo</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.error }]}>{outOfStockCount}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Sin stock</Text>
        </View>
      </View>

      {/* Search */}
      <View style={[styles.searchContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ fontSize: 16 }}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Buscar producto..."
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Product list */}
      <FlatList
        data={filteredProducts}
        renderItem={renderProduct}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📦</Text>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Sin productos</Text>
          </View>
        }
      />

      {/* Product Form Modal */}
      <Modal visible={showForm} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.formModal, { backgroundColor: colors.surface }]}>
            <View style={styles.formModalHeader}>
              <Text style={[styles.formModalTitle, { color: colors.foreground }]}>
                {editingProduct ? "Editar producto" : "Nuevo producto"}
              </Text>
              <TouchableOpacity onPress={() => setShowForm(false)}>
                <Text style={[styles.formModalClose, { color: colors.muted }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.formContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formField}>
                <Text style={[styles.formLabel, { color: colors.muted }]}>Nombre *</Text>
                <TextInput
                  style={[styles.formInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                  placeholder="Nombre del producto"
                  placeholderTextColor={colors.muted}
                  value={form.name}
                  onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
                />
              </View>

              <View style={styles.formField}>
                <Text style={[styles.formLabel, { color: colors.muted }]}>Categoría *</Text>
                <TouchableOpacity
                  style={[styles.formPicker, { borderColor: colors.border, backgroundColor: colors.background }]}
                  onPress={() => setShowCategoryPicker(true)}
                >
                  <Text style={[styles.formPickerText, { color: colors.foreground }]}>{form.category}</Text>
                  <Text style={{ color: colors.muted }}>▼</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formRow}>
                <View style={[styles.formField, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { color: colors.muted }]}>Tipo</Text>
                  <TextInput
                    style={[styles.formInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder="Ej: Tubo, Llave..."
                    placeholderTextColor={colors.muted}
                    value={form.type}
                    onChangeText={(t) => setForm((f) => ({ ...f, type: t }))}
                  />
                </View>
                <View style={[styles.formField, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { color: colors.muted }]}>Medida</Text>
                  <TextInput
                    style={[styles.formInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder='Ej: 1/2", 3m...'
                    placeholderTextColor={colors.muted}
                    value={form.size}
                    onChangeText={(t) => setForm((f) => ({ ...f, size: t }))}
                  />
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={[styles.formField, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { color: colors.muted }]}>Precio (MXN) *</Text>
                  <TextInput
                    style={[styles.formInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder="0.00"
                    placeholderTextColor={colors.muted}
                    value={form.price}
                    onChangeText={(t) => setForm((f) => ({ ...f, price: t }))}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={[styles.formField, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { color: colors.muted }]}>Stock *</Text>
                  <TextInput
                    style={[styles.formInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder="0"
                    placeholderTextColor={colors.muted}
                    value={form.stock}
                    onChangeText={(t) => setForm((f) => ({ ...f, stock: t }))}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.formField}>
                <Text style={[styles.formLabel, { color: colors.muted }]}>Descripción</Text>
                <TextInput
                  style={[styles.formInputMultiline, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                  placeholder="Descripción del producto..."
                  placeholderTextColor={colors.muted}
                  value={form.description}
                  onChangeText={(t) => setForm((f) => ({ ...f, description: t }))}
                  multiline
                  numberOfLines={3}
                />
              </View>

              {/* Barcode field */}
              <View style={styles.formField}>
                <Text style={[styles.formLabel, { color: colors.muted }]}>Código de barras</Text>
                <View style={styles.barcodeRow}>
                  <TextInput
                    style={[styles.formInput, styles.barcodeInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder="Ej: FERR000021 o escanear 📷"
                    placeholderTextColor={colors.muted}
                    value={form.barcode}
                    onChangeText={(t) => setForm((f) => ({ ...f, barcode: t }))}
                    autoCapitalize="characters"
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    style={[styles.barcodeScanBtn, { backgroundColor: colors.primary }]}
                    onPress={() => setShowBarcodeScanner(true)}
                  >
                    <Text style={styles.barcodeScanBtnText}>📷</Text>
                  </TouchableOpacity>
                </View>
                {form.barcode ? (
                  <Text style={[styles.barcodePreview, { color: colors.success }]}>✅ Código: {form.barcode}</Text>
                ) : null}
              </View>

              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSave}
              >
                <Text style={styles.saveBtnText}>
                  {editingProduct ? "Guardar cambios" : "Agregar producto"}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Category Picker Modal */}
      <Modal visible={showCategoryPicker} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setShowCategoryPicker(false)}
        >
          <View style={[styles.categoryPickerModal, { backgroundColor: colors.surface }]}>
            {CATEGORY_OPTIONS.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryOption,
                  { borderBottomColor: colors.border },
                  form.category === cat && { backgroundColor: colors.primary + "15" },
                ]}
                onPress={() => { setForm((f) => ({ ...f, category: cat })); setShowCategoryPicker(false); }}
              >
                <Text style={[styles.categoryOptionText, { color: form.category === cat ? colors.primary : colors.foreground }]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Barcode Scanner for admin form */}
      <BarcodeScannerModal
        visible={showBarcodeScanner}
        onClose={() => setShowBarcodeScanner(false)}
        onScanned={handleAdminBarcodeScanned}
        title="Escanear código de producto"
        subtitle="Apunta la cámara al código de barras del producto"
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
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  addBtn: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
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
    fontSize: 22,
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
    padding: 12,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  listContent: {
    padding: 12,
    gap: 10,
    paddingBottom: 24,
  },
  productRow: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    alignItems: "center",
  },
  productEmoji: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  productInfo: {
    flex: 1,
    gap: 2,
  },
  productName: {
    fontSize: 13,
    fontWeight: "600",
  },
  productMeta: {
    fontSize: 11,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: "800",
    marginTop: 2,
  },
  productActions: {
    alignItems: "flex-end",
    gap: 6,
  },
  stockControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  stockBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stockBtnText: {
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 18,
  },
  stockValue: {
    fontSize: 14,
    fontWeight: "800",
    minWidth: 28,
    textAlign: "center",
  },
  editDeleteRow: {
    flexDirection: "row",
    gap: 6,
  },
  editBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1.5,
  },
  editBtnText: {
    fontSize: 11,
    fontWeight: "700",
  },
  deleteBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1.5,
  },
  deleteBtnText: {
    fontSize: 11,
    fontWeight: "700",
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
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  formModal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  formModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.08)",
  },
  formModalTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  formModalClose: {
    fontSize: 20,
    fontWeight: "600",
  },
  formContent: {
    padding: 20,
    gap: 14,
    paddingBottom: 40,
  },
  formField: {
    gap: 6,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  formInput: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
  },
  formInputMultiline: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: "top",
  },
  formPicker: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  formPickerText: {
    fontSize: 15,
    fontWeight: "500",
  },
  formRow: {
    flexDirection: "row",
    gap: 12,
  },
  saveBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  categoryPickerModal: {
    borderRadius: 16,
    margin: 32,
    overflow: "hidden",
  },
  categoryOption: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  categoryOptionText: {
    fontSize: 15,
    fontWeight: "600",
  },
  barcodeRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  barcodeInput: {
    flex: 1,
  },
  barcodeScanBtn: {
    width: 46,
    height: 46,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  barcodeScanBtnText: {
    fontSize: 20,
  },
  barcodePreview: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "monospace",
  },
  alertBanner: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  alertBannerText: {
    fontSize: 13,
    fontWeight: "700",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  headerIconBtnText: {
    fontSize: 18,
  },
});
