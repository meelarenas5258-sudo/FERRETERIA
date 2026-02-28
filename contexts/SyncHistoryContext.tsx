/**
 * SyncHistoryContext — Track synchronization events and statistics
 * 
 * Maintains a history of sync operations, conflicts, and statistics for the dashboard.
 */

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const SYNC_HISTORY_KEY = "@ferreteria_sync_history";
const MAX_HISTORY_ITEMS = 100;

export interface SyncEvent {
  id: string;
  timestamp: number;
  type: "sync_start" | "sync_success" | "sync_error" | "conflict_resolved";
  itemsCount: number;
  duration: number; // ms
  error?: string;
  conflictDetails?: {
    local: any;
    remote: any;
    resolved: any;
  };
}

interface SyncHistoryContextValue {
  events: SyncEvent[];
  stats: {
    totalSyncs: number;
    successfulSyncs: number;
    failedSyncs: number;
    conflictsResolved: number;
    averageSyncTime: number;
    lastSyncTime: number | null;
  };
  recordEvent: (event: Omit<SyncEvent, "id">) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const SyncHistoryContext = createContext<SyncHistoryContextValue | null>(null);

export function useSyncHistory() {
  const ctx = useContext(SyncHistoryContext);
  if (!ctx) throw new Error("useSyncHistory must be used inside SyncHistoryProvider");
  return ctx;
}

export function SyncHistoryProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<SyncEvent[]>([]);

  // Load history on mount
  useEffect(() => {
    (async () => {
      try {
        const data = await AsyncStorage.getItem(SYNC_HISTORY_KEY);
        if (data) {
          setEvents(JSON.parse(data));
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const recordEvent = useCallback(async (event: Omit<SyncEvent, "id">) => {
    const fullEvent: SyncEvent = {
      ...event,
      id: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };

    setEvents((prev) => {
      const updated = [fullEvent, ...prev].slice(0, MAX_HISTORY_ITEMS);
      AsyncStorage.setItem(SYNC_HISTORY_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const clearHistory = useCallback(async () => {
    setEvents([]);
    try {
      await AsyncStorage.removeItem(SYNC_HISTORY_KEY);
    } catch {
      // ignore
    }
  }, []);

  // Calculate stats
  const stats = {
    totalSyncs: events.filter((e) => e.type === "sync_start").length,
    successfulSyncs: events.filter((e) => e.type === "sync_success").length,
    failedSyncs: events.filter((e) => e.type === "sync_error").length,
    conflictsResolved: events.filter((e) => e.type === "conflict_resolved").length,
    averageSyncTime:
      events.filter((e) => e.type === "sync_success").length > 0
        ? Math.round(
            events.filter((e) => e.type === "sync_success").reduce((sum, e) => sum + e.duration, 0) /
              events.filter((e) => e.type === "sync_success").length
          )
        : 0,
    lastSyncTime: events.find((e) => e.type === "sync_success")?.timestamp ?? null,
  };

  return (
    <SyncHistoryContext.Provider value={{ events, stats, recordEvent, clearHistory }}>
      {children}
    </SyncHistoryContext.Provider>
  );
}
