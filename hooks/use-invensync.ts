/**
 * useInvenSync — Hook for synchronizing with InvenSync web dashboard
 *
 * Usage:
 *   const { status, syncSale, syncProducts, syncNow } = useInvenSync();
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus, Platform } from "react-native";
import {
  pushProducts,
  pushSale,
  pullProducts,
  flushSyncQueue,
  enqueueSync,
  checkInvenSyncHealth,
  type SyncStatus,
} from "@/lib/invensync";
import type { Product } from "@/contexts/CartContext";
import type { SaleRecord } from "@/contexts/SalesHistoryContext";

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useInvenSync() {
  const [status, setStatus] = useState<SyncStatus>("idle");
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const isSyncing = useRef(false);

  // ── Health check on mount ──────────────────────────────────────────────────
  useEffect(() => {
    checkInvenSyncHealth().then(setIsOnline);
  }, []);

  // ── Flush queue when app comes to foreground ───────────────────────────────
  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      async (nextState: AppStateStatus) => {
        if (nextState === "active") {
          const online = await checkInvenSyncHealth();
          setIsOnline(online);
          if (online) {
            const { flushed } = await flushSyncQueue();
            if (flushed > 0) setLastSyncedAt(new Date());
          }
        }
      }
    );
    return () => subscription.remove();
  }, []);

  // ── Sync a completed sale to InvenSync ────────────────────────────────────
  const syncSale = useCallback(async (sale: SaleRecord): Promise<boolean> => {
    try {
      const result = await pushSale(sale);
      if (result.accepted.length > 0) {
        setLastSyncedAt(new Date());
        setStatus("success");
        return true;
      }
      return false;
    } catch {
      // Queue for later retry
      await enqueueSync("sale", sale);
      setStatus("error");
      return false;
    }
  }, []);

  // ── Sync product catalog to InvenSync ─────────────────────────────────────
  const syncProducts = useCallback(
    async (products: Product[]): Promise<boolean> => {
      if (isSyncing.current) return false;
      isSyncing.current = true;
      setStatus("syncing");
      try {
        const result = await pushProducts(products);
        setLastSyncedAt(new Date());
        setStatus("success");
        return result.accepted.length > 0;
      } catch {
        setStatus("error");
        return false;
      } finally {
        isSyncing.current = false;
      }
    },
    []
  );

  // ── Pull products from InvenSync ──────────────────────────────────────────
  const pullFromInvenSync = useCallback(async (): Promise<Product[]> => {
    try {
      const products = await pullProducts();
      if (products.length > 0) setLastSyncedAt(new Date());
      return products;
    } catch {
      return [];
    }
  }, []);

  // ── Manual full sync ──────────────────────────────────────────────────────
  const syncNow = useCallback(
    async (products: Product[]): Promise<{ ok: boolean; message: string }> => {
      if (isSyncing.current) return { ok: false, message: "Sincronización en progreso" };
      isSyncing.current = true;
      setStatus("syncing");
      try {
        const online = await checkInvenSyncHealth();
        if (!online) {
          setIsOnline(false);
          setStatus("offline");
          return { ok: false, message: "InvenSync no disponible" };
        }
        setIsOnline(true);

        // 1. Flush pending queue
        await flushSyncQueue();

        // 2. Push local catalog
        const pushResult = await pushProducts(products);

        setLastSyncedAt(new Date());
        setStatus("success");
        return {
          ok: true,
          message: `✅ ${pushResult.accepted.length} productos sincronizados`,
        };
      } catch (err) {
        setStatus("error");
        return {
          ok: false,
          message: `Error: ${err instanceof Error ? err.message : "desconocido"}`,
        };
      } finally {
        isSyncing.current = false;
      }
    },
    []
  );

  return {
    status,
    isOnline,
    lastSyncedAt,
    syncSale,
    syncProducts,
    pullFromInvenSync,
    syncNow,
  };
}
