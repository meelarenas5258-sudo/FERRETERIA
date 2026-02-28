/**
 * Offline Mode Utilities — Connection detection, queuing, and auto-sync
 * 
 * Provides utilities for detecting network connectivity and managing offline operations.
 * Automatically queues operations when offline and syncs when connection returns.
 */

import * as Network from "expo-network";
import AsyncStorage from "@react-native-async-storage/async-storage";

const OFFLINE_QUEUE_KEY = "@ferreteria_offline_queue";
const CONNECTION_STATUS_KEY = "@ferreteria_connection_status";

export type OfflineOperation = {
  id: string;
  type: "product_update" | "sale_create" | "customer_upsert" | "sync_request";
  data: any;
  timestamp: number;
  retries: number;
};

export interface OfflineState {
  isOnline: boolean;
  pendingOperations: number;
  lastSyncTime: number | null;
}

/**
 * Check if device is currently online
 */
export async function checkConnectivity(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected ?? false;
  } catch {
    return false;
  }
}

/**
 * Queue an operation for later sync
 */
export async function queueOfflineOperation(operation: Omit<OfflineOperation, "id" | "retries" | "timestamp">): Promise<string> {
  const id = `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const fullOp: OfflineOperation = {
    ...operation,
    id,
    timestamp: Date.now(),
    retries: 0,
  };

  try {
    const existing = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    const queue: OfflineOperation[] = existing ? JSON.parse(existing) : [];
    queue.push(fullOp);
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch (err) {
    console.error("Failed to queue offline operation:", err);
  }

  return id;
}

/**
 * Get all pending offline operations
 */
export async function getPendingOperations(): Promise<OfflineOperation[]> {
  try {
    const data = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

/**
 * Remove operation from queue after successful sync
 */
export async function removeOfflineOperation(operationId: string): Promise<void> {
  try {
    const data = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!data) return;

    const queue: OfflineOperation[] = JSON.parse(data);
    const filtered = queue.filter((op) => op.id !== operationId);
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error("Failed to remove offline operation:", err);
  }
}

/**
 * Increment retry count for operation
 */
export async function incrementRetry(operationId: string): Promise<void> {
  try {
    const data = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!data) return;

    const queue: OfflineOperation[] = JSON.parse(data);
    const op = queue.find((o) => o.id === operationId);
    if (op) {
      op.retries++;
      await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    }
  } catch (err) {
    console.error("Failed to increment retry:", err);
  }
}

/**
 * Clear all pending operations (use with caution)
 */
export async function clearOfflineQueue(): Promise<void> {
  try {
    await AsyncStorage.removeItem(OFFLINE_QUEUE_KEY);
  } catch (err) {
    console.error("Failed to clear offline queue:", err);
  }
}

/**
 * Get current offline state
 */
export async function getOfflineState(): Promise<OfflineState> {
  try {
    const isOnline = await checkConnectivity();
    const ops = await getPendingOperations();
    const lastSync = await AsyncStorage.getItem(CONNECTION_STATUS_KEY);

    return {
      isOnline,
      pendingOperations: ops.length,
      lastSyncTime: lastSync ? parseInt(lastSync, 10) : null,
    };
  } catch {
    return {
      isOnline: false,
      pendingOperations: 0,
      lastSyncTime: null,
    };
  }
}

/**
 * Record last sync time
 */
export async function recordSyncTime(): Promise<void> {
  try {
    await AsyncStorage.setItem(CONNECTION_STATUS_KEY, Date.now().toString());
  } catch (err) {
    console.error("Failed to record sync time:", err);
  }
}

/**
 * Subscribe to network changes
 */
export function subscribeToNetworkChanges(callback: (isOnline: boolean) => void): () => void {
  const unsubscribe = Network.addNetworkStateListener((state: any) => {
    callback(state.isConnected ?? false);
  });

  return () => unsubscribe.remove();
}
