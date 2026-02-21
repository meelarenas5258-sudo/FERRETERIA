/**
 * useStockAlerts — Local push notifications for low-stock products
 *
 * Checks product stock after each sale and schedules a local notification
 * when any product falls below its minimum threshold.
 */

import { useCallback, useEffect, useRef } from "react";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useProducts } from "@/contexts/ProductsContext";

const STORAGE_KEY = "@ferreteria_stock_thresholds";
const DEFAULT_THRESHOLD = 5; // units

// ─── Notification handler (configure once at module level) ───────────────────

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

// ─── Permission request ───────────────────────────────────────────────────────

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

// ─── Schedule a low-stock notification ───────────────────────────────────────

async function scheduleStockAlert(productName: string, stock: number, threshold: number) {
  if (Platform.OS === "web") return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "⚠️ Stock bajo",
      body: `${productName}: solo quedan ${stock} unidades (mínimo: ${threshold})`,
      sound: true,
      data: { type: "low_stock", productName, stock, threshold },
    },
    trigger: null, // fire immediately
  });
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface StockThreshold {
  productId: string;
  threshold: number;
}

export function useStockAlerts() {
  const { products } = useProducts();
  const thresholdsRef = useRef<Record<string, number>>({});
  const permGranted = useRef(false);

  // Load thresholds from AsyncStorage
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) thresholdsRef.current = JSON.parse(raw);
      } catch {
        // ignore
      }
      permGranted.current = await requestNotificationPermission();
    })();
  }, []);

  /**
   * Check all products and fire notifications for those below threshold.
   * Call this after completing a sale.
   */
  const checkStockLevels = useCallback(async () => {
    if (!permGranted.current) return;

    const lowStock: Array<{ name: string; stock: number; threshold: number }> = [];

    for (const product of products) {
      const threshold = thresholdsRef.current[product.id] ?? DEFAULT_THRESHOLD;
      const stock = product.stock ?? 0;
      if (stock <= threshold) {
        lowStock.push({ name: product.name, stock, threshold });
      }
    }

    if (lowStock.length === 0) return;

    if (lowStock.length === 1) {
      await scheduleStockAlert(lowStock[0].name, lowStock[0].stock, lowStock[0].threshold);
    } else {
      // Bundle multiple low-stock items into one notification
      if (Platform.OS !== "web") {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `⚠️ ${lowStock.length} productos con stock bajo`,
            body: lowStock.map((p) => `• ${p.name}: ${p.stock} uds`).join("\n"),
            sound: true,
            data: { type: "low_stock_batch", items: lowStock },
          },
          trigger: null,
        });
      }
    }

    return lowStock;
  }, [products]);

  /**
   * Update the minimum threshold for a specific product.
   */
  const setThreshold = useCallback(async (productId: string, threshold: number) => {
    thresholdsRef.current = { ...thresholdsRef.current, [productId]: threshold };
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(thresholdsRef.current));
    } catch {
      // ignore
    }
  }, []);

  /**
   * Get the threshold for a product (default: 5).
   */
  const getThreshold = useCallback((productId: string): number => {
    return thresholdsRef.current[productId] ?? DEFAULT_THRESHOLD;
  }, []);

  /**
   * Get all products currently below their threshold.
   */
  const getLowStockProducts = useCallback(() => {
    return products.filter((p) => {
      const threshold = thresholdsRef.current[p.id] ?? DEFAULT_THRESHOLD;
      return (p.stock ?? 0) <= threshold;
    });
  }, [products]);

  return {
    checkStockLevels,
    setThreshold,
    getThreshold,
    getLowStockProducts,
    requestPermission: requestNotificationPermission,
  };
}
