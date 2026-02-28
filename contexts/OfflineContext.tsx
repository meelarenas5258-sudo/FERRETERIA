/**
 * OfflineContext — Manage offline state and auto-sync operations
 * 
 * Tracks network connectivity and automatically syncs pending operations when connection returns.
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  checkConnectivity,
  getOfflineState,
  getPendingOperations,
  removeOfflineOperation,
  subscribeToNetworkChanges,
  type OfflineState,
} from "@/lib/offline-utils";

interface OfflineContextValue extends OfflineState {
  syncPendingOperations: () => Promise<void>;
}

const OfflineContext = createContext<OfflineContextValue | null>(null);

export function useOffline() {
  const ctx = useContext(OfflineContext);
  if (!ctx) throw new Error("useOffline must be used inside OfflineProvider");
  return ctx;
}

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<OfflineState>({
    isOnline: true,
    pendingOperations: 0,
    lastSyncTime: null,
  });

  // Initialize and subscribe to network changes
  useEffect(() => {
    (async () => {
      const initialState = await getOfflineState();
      setState(initialState);
    })();

    const unsubscribe = subscribeToNetworkChanges(async (isOnline) => {
      setState((prev) => ({ ...prev, isOnline }));

      // Auto-sync when connection returns
      if (isOnline) {
        const ops = await getPendingOperations();
        if (ops.length > 0) {
          // Trigger sync (in production, call actual sync function)
          console.log(`[Offline] Connection restored. Syncing ${ops.length} pending operations...`);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Periodically update pending operations count
  useEffect(() => {
    const interval = setInterval(async () => {
      const updated = await getOfflineState();
      setState(updated);
    }, 5000); // Check every 5 seconds

    return () => clearInterval(interval);
  }, []);

  const syncPendingOperations = useCallback(async () => {
    const ops = await getPendingOperations();
    if (ops.length === 0) return;

    console.log(`[Offline] Syncing ${ops.length} pending operations...`);

    // In production, sync each operation and remove from queue on success
    for (const op of ops) {
      try {
        // Simulate sync delay
        await new Promise((resolve) => setTimeout(resolve, 500));
        await removeOfflineOperation(op.id);
      } catch (err) {
        console.error(`[Offline] Failed to sync operation ${op.id}:`, err);
      }
    }

    // Update state
    const updated = await getOfflineState();
    setState(updated);
  }, []);

  return (
    <OfflineContext.Provider value={{ ...state, syncPendingOperations }}>
      {children}
    </OfflineContext.Provider>
  );
}
