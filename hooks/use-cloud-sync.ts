import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { trpc } from "@/lib/trpc";
import { useSalesHistory } from "@/contexts/SalesHistoryContext";

const SYNC_QUEUE_KEY = "@ferreteria_pos_sync_queue";

export type SyncStatus = "idle" | "syncing" | "success" | "error" | "offline";

/**
 * useCloudSync — background hook that syncs unsynced local sales to the server.
 *
 * Usage: call once in a top-level screen (e.g., reports or history).
 * The hook automatically syncs on mount and after each new sale is added.
 */
export function useCloudSync() {
  const { sales } = useSalesHistory();
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const isSyncing = useRef(false);

  const { markSynced } = useSalesHistory();
  const createSaleMutation = trpc.sales.create.useMutation();

  const syncPendingSales = useCallback(async () => {
    if (isSyncing.current) return;
    isSyncing.current = true;
    setSyncStatus("syncing");

    try {
      const unsyncedSales = sales.filter((s) => !s.synced);
      if (unsyncedSales.length === 0) {
        setSyncStatus("idle");
        isSyncing.current = false;
        return;
      }

      let successCount = 0;
      for (const sale of unsyncedSales) {
        try {
          await createSaleMutation.mutateAsync({
            folio: sale.folio,
            saleDate: sale.date,
            subtotal: sale.subtotal,
            discount: sale.discount,
            tax: sale.tax,
            total: sale.total,
            paymentMethod: sale.paymentMethod,
            cashReceived: sale.cashReceived,
            change: sale.change,
            notes: sale.notes,
            items: sale.items.map((item) => ({
              productId: item.product.id,
              productName: item.product.name,
              productCategory: item.product.category,
              unitPrice: item.product.price,
              quantity: item.quantity,
              itemDiscount: item.itemDiscount ?? 0,
            })),
          });
          await markSynced(sale.id);
          successCount++;
        } catch {
          // Individual sale sync failure — continue with others
        }
      }

      if (successCount > 0) {
        setLastSyncTime(new Date());
        setSyncStatus("success");
      } else {
        setSyncStatus("error");
      }
    } catch {
      setSyncStatus("error");
    } finally {
      isSyncing.current = false;
    }
  }, [sales, createSaleMutation, markSynced]);

  // Auto-sync when new unsynced sales appear
  useEffect(() => {
    const hasUnsynced = sales.some((s) => !s.synced);
    if (hasUnsynced) {
      syncPendingSales();
    }
  }, [sales.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    syncStatus,
    lastSyncTime,
    syncPendingSales,
    pendingCount: sales.filter((s) => !s.synced).length,
  };
}
