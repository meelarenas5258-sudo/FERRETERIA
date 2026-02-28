import { describe, it, expect, beforeEach } from "vitest";
import { createDebounce, BatchQueue, resolveConflict, mergeProducts } from "./sync-utils";

describe("Synchronization Utilities", () => {
  describe("createDebounce", () => {
    it("should debounce function calls", async () => {
      let callCount = 0;
      const fn = async () => {
        callCount++;
        return callCount;
      };

      const debounced = createDebounce(fn, 100);

      // Call multiple times
      debounced();
      debounced();
      debounced();

      // Wait for debounce
      await new Promise((resolve) => setTimeout(resolve, 150));

      // Should only call once
      expect(callCount).toBe(1);
    });

    it("should return the result of the debounced function", async () => {
      const fn = async () => "result";
      const debounced = createDebounce(fn, 50);

      const result = await debounced();
      expect(result).toBe("result");
    });
  });

  describe("BatchQueue", () => {
    it("should batch items and flush on delay", async () => {
      const flushedItems: any[] = [];
      const queue = new BatchQueue({
        flushDelayMs: 100,
        onFlush: async (items) => {
          flushedItems.push(...items);
        },
      });

      queue.add("1", { id: 1, name: "Item 1" });
      queue.add("2", { id: 2, name: "Item 2" });

      expect(queue.size()).toBe(2);

      // Wait for flush
      await new Promise((resolve) => setTimeout(resolve, 150));

      expect(flushedItems.length).toBe(2);
      expect(queue.size()).toBe(0);
    });

    it("should flush when max batch size is reached", async () => {
      let flushCount = 0;
      const queue = new BatchQueue({
        maxBatchSize: 3,
        flushDelayMs: 1000,
        onFlush: async () => {
          flushCount++;
        },
      });

      queue.add("1", { id: 1 });
      queue.add("2", { id: 2 });
      expect(flushCount).toBe(0);

      queue.add("3", { id: 3 });
      // Should flush immediately when reaching max size
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(flushCount).toBe(1);
    });
  });

  describe("resolveConflict", () => {
    it("should prefer local version with 'local' strategy", () => {
      const local = { id: 1, name: "Local", updatedAt: 100 };
      const remote = { id: 1, name: "Remote", updatedAt: 200 };

      const result = resolveConflict(local, remote, { strategy: "local" });
      expect(result.name).toBe("Local");
    });

    it("should prefer remote version with 'remote' strategy", () => {
      const local = { id: 1, name: "Local", updatedAt: 100 };
      const remote = { id: 1, name: "Remote", updatedAt: 200 };

      const result = resolveConflict(local, remote, { strategy: "remote" });
      expect(result.name).toBe("Remote");
    });

    it("should prefer newer version with timestamp strategy", () => {
      const local = { id: 1, name: "Local", updatedAt: 100 };
      const remote = { id: 1, name: "Remote", updatedAt: 200 };

      const result = resolveConflict(local, remote, {
        strategy: "merge",
        useTimestamp: true,
      });
      expect(result.name).toBe("Remote");
    });

    it("should use custom merge function", () => {
      const local = { id: 1, name: "Local", stock: 10 };
      const remote = { id: 1, name: "Remote", stock: 20 };

      const result = resolveConflict(local, remote, {
        strategy: "merge",
        merge: (l, r) => ({ ...r, stock: l.stock }),
      });

      expect(result.name).toBe("Remote");
      expect(result.stock).toBe(10);
    });
  });

  describe("mergeProducts", () => {
    it("should keep local stock and use remote price/name", () => {
      const local = { id: 1, name: "Old Name", price: 100, stock: 50, updatedAt: 100 };
      const remote = { id: 1, name: "New Name", price: 150, stock: 30, updatedAt: 200 };

      const result = mergeProducts(local, remote);

      expect(result.name).toBe("New Name");
      expect(result.price).toBe(150);
      expect(result.stock).toBe(50); // Local stock preserved
      expect(result.updatedAt).toBe(200);
    });
  });
});
