/**
 * Synchronization utilities for real-time data updates across contexts
 * Provides debouncing, batching, and offline-first synchronization
 */

// ─── Debounce ─────────────────────────────────────────────────────────────────

export function createDebounce<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  delayMs: number
): (...args: Parameters<T>) => Promise<ReturnType<T>> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastPromise: Promise<any> = Promise.resolve();

  return async (...args: Parameters<T>) => {
    return new Promise((resolve, reject) => {
      if (timeoutId) clearTimeout(timeoutId);

      timeoutId = setTimeout(async () => {
        try {
          const result = await fn(...args);
          lastPromise = Promise.resolve(result);
          resolve(result);
        } catch (error) {
          lastPromise = Promise.reject(error);
          reject(error);
        }
      }, delayMs);
    });
  };
}

// ─── Batch Updates ────────────────────────────────────────────────────────────

interface BatchItem<T> {
  id: string;
  data: T;
  timestamp: number;
}

export class BatchQueue<T> {
  private queue: Map<string, BatchItem<T>> = new Map();
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private flushDelayMs: number;
  private maxBatchSize: number;
  private onFlush: (items: T[]) => Promise<void>;

  constructor(config: {
    flushDelayMs?: number;
    maxBatchSize?: number;
    onFlush: (items: T[]) => Promise<void>;
  }) {
    this.flushDelayMs = config.flushDelayMs ?? 500;
    this.maxBatchSize = config.maxBatchSize ?? 50;
    this.onFlush = config.onFlush;
  }

  add(id: string, data: T) {
    this.queue.set(id, { id, data, timestamp: Date.now() });

    if (this.queue.size >= this.maxBatchSize) {
      this.flush();
    } else {
      this.scheduleFlush();
    }
  }

  private scheduleFlush() {
    if (this.flushTimer) return;

    this.flushTimer = setTimeout(() => {
      this.flush();
    }, this.flushDelayMs);
  }

  async flush() {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    if (this.queue.size === 0) return;

    const items = Array.from(this.queue.values()).map((item) => item.data);
    this.queue.clear();

    try {
      await this.onFlush(items);
    } catch (error) {
      console.error("Batch flush error:", error);
    }
  }

  size() {
    return this.queue.size;
  }
}

// ─── Sync State ────────────────────────────────────────────────────────────────

export type SyncStatus = "idle" | "syncing" | "success" | "error" | "offline";

export interface SyncState {
  status: SyncStatus;
  lastSyncedAt: string | null;
  pendingChanges: number;
  error: string | null;
}

export const initialSyncState: SyncState = {
  status: "idle",
  lastSyncedAt: null,
  pendingChanges: 0,
  error: null,
};

// ─── Conflict Resolution ──────────────────────────────────────────────────────

export interface ConflictResolutionStrategy {
  /** "local" = prefer local changes, "remote" = prefer remote, "merge" = merge both */
  strategy: "local" | "remote" | "merge";
  /** Timestamp-based resolution: prefer newer data */
  useTimestamp?: boolean;
  /** Custom merge function */
  merge?: <T>(local: T, remote: T) => T;
}

export function resolveConflict<T extends { id: number; updatedAt?: number }>(
  local: T,
  remote: T,
  strategy: ConflictResolutionStrategy
): T {
  // If using timestamp strategy, prefer newer version
  if (strategy.useTimestamp && local.updatedAt && remote.updatedAt) {
    return local.updatedAt > remote.updatedAt ? local : remote;
  }

  // Apply resolution strategy
  switch (strategy.strategy) {
    case "local":
      return local;
    case "remote":
      return remote;
    case "merge":
      return strategy.merge ? strategy.merge(local, remote) : { ...remote, ...local };
    default:
      return local;
  }
}

/** Default merge strategy for products: keep local stock, use remote price/name */
export function mergeProducts(local: any, remote: any): any {
  return {
    ...remote,
    stock: local.stock, // Keep local stock (more up-to-date)
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0),
  };
}

/** Default merge strategy for sales: combine both, keep all items */
export function mergeSales(local: any, remote: any): any {
  return {
    ...remote,
    items: [...(local.items || []), ...(remote.items || [])],
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0),
  };
}
