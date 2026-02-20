import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Pressable,
  Platform,
} from "react-native";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useCart } from "@/contexts/CartContext";
import { CATEGORIES, SAMPLE_PRODUCTS, formatPrice, searchProducts, type Category } from "@/lib/data";
import type { Product } from "@/contexts/CartContext";

function ProductCard({ product }: { product: Product }) {
  const colors = useColors();
  const { addToCart, isInCart, getItemQuantity } = useCart();
  const inCart = isInCart(product.id);
  const qty = getItemQuantity(product.id);

  const handleAdd = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    addToCart(product);
  }, [addToCart, product]);

  const isLowStock = product.stock > 0 && product.stock <= 5;
  const isOutOfStock = product.stock === 0;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {/* Product image placeholder */}
      <View style={[styles.imageContainer, { backgroundColor: colors.background }]}>
        <Text style={styles.imageEmoji}>
          {product.category === "Plomería" ? "🔧" :
           product.category === "Cobre" ? "🔩" :
           product.category === "PVC" ? "🪠" :
           product.category === "Gas" ? "🔥" :
           product.category === "Eléctrico" ? "⚡" :
           product.category === "Herramientas" ? "🛠️" : "🔨"}
        </Text>
        {inCart && (
          <View style={[styles.inCartBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.inCartText}>{qty}</Text>
          </View>
        )}
      </View>

      {/* Product info */}
      <View style={styles.cardContent}>
        <Text style={[styles.categoryLabel, { color: colors.primary }]} numberOfLines={1}>
          {product.category}
        </Text>
        <Text style={[styles.productName, { color: colors.foreground }]} numberOfLines={2}>
          {product.name}
        </Text>
        {product.size && (
          <Text style={[styles.sizeLabel, { color: colors.muted }]}>{product.size}</Text>
        )}
        <Text style={[styles.price, { color: colors.foreground }]}>
          {formatPrice(product.price)}
        </Text>

        {/* Stock indicator */}
        <View style={styles.stockRow}>
          <View style={[
            styles.stockDot,
            { backgroundColor: isOutOfStock ? colors.error : isLowStock ? colors.warning : colors.success }
          ]} />
          <Text style={[styles.stockText, { color: isOutOfStock ? colors.error : isLowStock ? colors.warning : colors.muted }]}>
            {isOutOfStock ? "Sin stock" : isLowStock ? `Últimas ${product.stock}` : `${product.stock} pzas`}
          </Text>
        </View>

        {/* Add button */}
        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            { backgroundColor: isOutOfStock ? colors.border : colors.primary },
            pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] },
          ]}
          onPress={handleAdd}
          disabled={isOutOfStock}
        >
          <Text style={[styles.addButtonText, { color: isOutOfStock ? colors.muted : "#FFFFFF" }]}>
            {inCart ? `+ Agregar (${qty})` : "+ Agregar"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function CatalogScreen() {
  const colors = useColors();
  const { itemCount, total } = useCart();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("Todos");

  const filteredProducts = useMemo(
    () => searchProducts(searchQuery, selectedCategory),
    [searchQuery, selectedCategory]
  );

  const handleCategorySelect = useCallback((cat: Category) => {
    setSelectedCategory(cat);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  const renderProduct = useCallback(
    ({ item }: { item: Product }) => <ProductCard product={item} />,
    []
  );

  const keyExtractor = useCallback((item: Product) => item.id.toString(), []);

  return (
    <ScreenContainer containerClassName="bg-background">
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Ferretería POS</Text>
            <Text style={styles.headerSubtitle}>Punto de Venta</Text>
          </View>
          {itemCount > 0 && (
            <TouchableOpacity
              style={styles.cartSummary}
              onPress={() => router.push("/cart" as any)}
            >
              <Text style={styles.cartSummaryText}>🛒 {itemCount} items</Text>
              <Text style={styles.cartSummaryTotal}>{formatPrice(total)}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Search bar */}
        <View style={[styles.searchBar, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: "#FFFFFF" }]}
            placeholder="Buscar producto, categoría, medida..."
            placeholderTextColor="rgba(255,255,255,0.6)"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Text style={styles.clearIcon}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category filters */}
      <View style={[styles.categoryContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: selectedCategory === cat ? colors.primary : colors.background,
                  borderColor: selectedCategory === cat ? colors.primary : colors.border,
                },
              ]}
              onPress={() => handleCategorySelect(cat)}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  { color: selectedCategory === cat ? "#FFFFFF" : colors.foreground },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Results count */}
      <View style={[styles.resultsBar, { backgroundColor: colors.background }]}>
        <Text style={[styles.resultsText, { color: colors.muted }]}>
          {filteredProducts.length} producto{filteredProducts.length !== 1 ? "s" : ""}
          {selectedCategory !== "Todos" ? ` en ${selectedCategory}` : ""}
          {searchQuery ? ` para "${searchQuery}"` : ""}
        </Text>
      </View>

      {/* Product grid */}
      <FlatList
        data={filteredProducts}
        renderItem={renderProduct}
        keyExtractor={keyExtractor}
        numColumns={2}
        contentContainerStyle={styles.productGrid}
        columnWrapperStyle={styles.columnWrapper}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🔍</Text>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              Sin resultados
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.muted }]}>
              No se encontraron productos para tu búsqueda
            </Text>
          </View>
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: "rgba(255,255,255,0.75)",
    marginTop: 1,
  },
  cartSummary: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: "flex-end",
  },
  cartSummaryText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  cartSummaryTotal: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 1,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchIcon: {
    fontSize: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
  },
  clearIcon: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 14,
    fontWeight: "600",
  },
  categoryContainer: {
    borderBottomWidth: 1,
  },
  categoryScroll: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  resultsBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  resultsText: {
    fontSize: 12,
    fontWeight: "500",
  },
  productGrid: {
    paddingHorizontal: 12,
    paddingBottom: 20,
    paddingTop: 4,
  },
  columnWrapper: {
    gap: 10,
    marginBottom: 10,
  },
  card: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  imageContainer: {
    height: 100,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  imageEmoji: {
    fontSize: 44,
  },
  inCartBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  inCartText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  cardContent: {
    padding: 10,
    gap: 3,
  },
  categoryLabel: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  productName: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  sizeLabel: {
    fontSize: 11,
    fontWeight: "500",
  },
  price: {
    fontSize: 16,
    fontWeight: "800",
    marginTop: 2,
  },
  stockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stockText: {
    fontSize: 10,
    fontWeight: "500",
  },
  addButton: {
    marginTop: 8,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  addButtonText: {
    fontSize: 12,
    fontWeight: "700",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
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
});
