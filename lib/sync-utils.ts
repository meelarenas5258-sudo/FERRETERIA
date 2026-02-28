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
