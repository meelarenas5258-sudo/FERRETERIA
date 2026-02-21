/**
 * InvenSyncContext — Global context for InvenSync web dashboard integration
 *
 * Provides sync status, auto-sync on sale completion, and manual sync trigger
 * to all screens in the app.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState, AppStateStatus } from "react-native";
import {
  checkInvenSyncHealth,
  flushSyncQueue,
  pushSale,
  pushProducts,
  enqueueSync,
  type SyncStatus,
  INVENSYNC_URL,
} from "@/lib/invensync";
import type { Product } from "./CartContext";
import type { SaleRecord } from "./SalesHistoryContext";
import { SAMPLE_PRODUCTS } from "@/lib/data";

// ─── Context types ────────────────────────────────────────────────────────────

interface InvenSyncContextValue {
  status: SyncStatus;
  isOnline: boolean;
  lastSyncedAt: Date | null;
  pendingCount: number;
  /** Call after a sale is completed to push it to InvenSync */
  onSaleCompleted: (sale: SaleRecord) => Promise<void>;
  /** Push all products to InvenSync */
  syncCatalog: (products?: Product[]) => Promise<{ ok: boolean; message: string }>;
  /** Full manual sync: flush queue + push catalog */
  syncNow: (products?: Product[]) => Promise<{ ok: boolean; message: string }>;
  /** Dashboard URL for deep linking */
  dashboardUrl: string;
  /** Whether auto-pull on mount has completed */
  autoPullDone: boolean;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const InvenSyncContext = createContext<InvenSyncContextValue | null>(null);

export function useInvenSyncContext() {
  const ctx = useContext(InvenSyncContext);
  if (!ctx) throw new Error("useInvenSyncContext must be used inside InvenSyncProvider");
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function InvenSyncProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<SyncStatus>("idle");
  const [isOnline, setIsOnline] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [autoPullDone, setAutoPullDone] = useState(false);
  const isSyncing = useRef(false);

  // ── Health check + auto-pull on mount ────────────────────────────────────
  useEffect(() => {
    (async () => {
      const online = await checkInvenSyncHealth();
      setIsOnline(online);
      setStatus(online ? "idle" : "offline");
      // Auto-pull is handled by ProductsContext on its own mount;
      // we just mark it done here so UI can react.
      setAutoPullDone(true);
    })();
  }, []);

  // ── Flush queue when app comes to foreground ───────────────────────────────
  useEffect(() => {
    const sub = AppState.addEventListener("change", async (state: AppStateStatus) => {
      if (state === "active") {
        const online = await checkInvenSyncHealth();
        setIsOnline(online);
        if (online) {
          const { flushed } = await flushSyncQueue();
          if (flushed > 0) {
            setLastSyncedAt(new Date());
            setPendingCount((c) => Math.max(0, c - flushed));
          }
        }
      }
    });
    return () => sub.remove();
  }, []);

  // ── Auto-sync when a sale is completed ────────────────────────────────────
  const onSaleCompleted = useCallback(async (sale: SaleRecord) => {
    try {
      const result = await pushSale(sale);
      if (result.accepted.length > 0) {
        setLastSyncedAt(new Date());
        setStatus("success");
        // Reset to idle after 3s
        setTimeout(() => setStatus("idle"), 3000);
      }
    } catch {
      await enqueueSync("sale", sale);
      setPendingCount((c) => c + 1);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  }, []);

  // ── Sync catalog ──────────────────────────────────────────────────────────
  const syncCatalog = useCallback(
    async (products: Product[] = SAMPLE_PRODUCTS): Promise<{ ok: boolean; message: string }> => {
      if (isSyncing.current) return { ok: false, message: "Sincronización en progreso" };
      isSyncing.current = true;
      setStatus("syncing");
      try {
        const result = await pushProducts(products);
        setLastSyncedAt(new Date());
        setStatus("success");
        setTimeout(() => setStatus("idle"), 3000);
        return { ok: true, message: `${result.accepted.length} productos enviados a InvenSync` };
      } catch (err) {
        setStatus("error");
        setTimeout(() => setStatus("idle"), 3000);
        return { ok: false, message: `Error: ${err instanceof Error ? err.message : "desconocido"}` };
      } finally {
        isSyncing.current = false;
      }
    },
    []
  );

  // ── Full manual sync ──────────────────────────────────────────────────────
  const syncNow = useCallback(
    async (products: Product[] = SAMPLE_PRODUCTS): Promise<{ ok: boolean; message: string }> => {
      if (isSyncing.current) return { ok: false, message: "Sincronización en progreso" };
      isSyncing.current = true;
      setStatus("syncing");
      try {
        const online = await checkInvenSyncHealth();
        if (!online) {
          setIsOnline(false);
          setStatus("offline");
          return { ok: false, message: "InvenSync no disponible. Verifica tu conexión." };
        }
        setIsOnline(true);

        // 1. Flush pending queue
        const { flushed } = await flushSyncQueue();
        if (flushed > 0) setPendingCount(0);

        // 2. Push catalog
        const pushResult = await pushProducts(products);

        setLastSyncedAt(new Date());
        setStatus("success");
        setTimeout(() => setStatus("idle"), 3000);
        return {
          ok: true,
          message: `✅ ${pushResult.accepted.length} productos sincronizados con InvenSync${flushed > 0 ? ` · ${flushed} ventas pendientes enviadas` : ""}`,
        };
      } catch (err) {
        setStatus("error");
        setTimeout(() => setStatus("idle"), 3000);
        return {
          ok: false,
          message: `Error de sincronización: ${err instanceof Error ? err.message : "desconocido"}`,
        };
      } finally {
        isSyncing.current = false;
      }
    },
    []
  );

  return (
    <InvenSyncContext.Provider
      value={{
        status,
        isOnline,
        lastSyncedAt,
        pendingCount,
        onSaleCompleted,
        syncCatalog,
        syncNow,
        dashboardUrl: INVENSYNC_URL,
        autoPullDone,
      }}
    >
      {children}
    </InvenSyncContext.Provider>
  );
}
