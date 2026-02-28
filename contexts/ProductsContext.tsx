/**
 * ProductsContext — Dynamic product catalog with InvenSync pull support
 *
 * Manages the product catalog locally with AsyncStorage persistence.
 * On mount and on demand, pulls updated products from InvenSync web dashboard.
 * Falls back to SAMPLE_PRODUCTS if InvenSync is unreachable or returns empty data.
 * 
 * v1.8.7: Added BatchQueue for debouncing stock changes and SyncStatus tracking
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SAMPLE_PRODUCTS, type Category } from "@/lib/data";
import { pullProducts } from "@/lib/invensync";
import { BatchQueue, type SyncStatus } from "@/lib/sync-utils";
import type { Product } from "@/contexts/CartContext";

// ─── Keys ─────────────────────────────────────────────────────────────────────

const PRODUCTS_STORAGE_KEY = "@ferreteria_products";
const LAST_PULL_TS_KEY = "@ferreteria_products_last_pull";

// ─── Types ────────────────────────────────────────────────────────────────────

export type PullStatus = "idle" | "pulling" | "success" | "error" | "no_changes";

interface ProductsContextValue {
  /** Current product catalog (local + pulled from InvenSync) */
  products: Product[];
  /** Status of the last pull operation */
  pullStatus: PullStatus;
  /** ISO string of last successful pull, or null if never pulled */
  lastPulledAt: string | null;
  /** Number of products updated in the last pull */
  lastPullCount: number;
  /** Synchronization status for stock changes */
  syncStatus: SyncStatus;
  /** Number of pending stock changes to sync */
  pendingChanges: number;
  /** Pull latest products from InvenSync and merge into local catalog */
  pullFromInvenSync: () => Promise<{ ok: boolean; message: string; count: number }>;
  /** Search products by query and category */
  searchProducts: (query: string, category?: Category) => Product[];
  /** Find product by exact barcode */
  findByBarcode: (barcode: string) => Product | undefined;
  /** Update a product locally (e.g. after admin edit) */
  updateProduct: (product: Product) => Promise<void>;
  /** Add a new product locally */
  addProduct: (product: Product) => Promise<void>;
  /** Delete a product locally */
  deleteProduct: (productId: number) => Promise<void>;
  /** Manually flush pending changes to sync */
  flushPendingChanges: () => Promise<void>;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const ProductsContext = createContext<ProductsContextValue | null>(null);

export function useProducts() {
  const ctx = useContext(ProductsContext);
  if (!ctx) throw new Error("useProducts must be used inside ProductsProvider");
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function ProductsProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(SAMPLE_PRODUCTS);
  const [pullStatus, setPullStatus] = useState<PullStatus>("idle");
  const [lastPulledAt, setLastPulledAt] = useState<string | null>(null);
  const [lastPullCount, setLastPullCount] = useState(0);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [pendingChanges, setPendingChanges] = useState(0);

  // ── Batch queue for stock changes ──────────────────────────────────────────
  const batchQueueRef = useRef<BatchQueue<Product> | null>(null);

  useEffect(() => {
    batchQueueRef.current = new BatchQueue({
      flushDelayMs: 1000,
      maxBatchSize: 20,
      onFlush: async (items) => {
        setSyncStatus("syncing");
        try {
          // Simulate sync to InvenSync (in production, call actual API)
          await new Promise((resolve) => setTimeout(resolve, 500));
          setSyncStatus("success");
          setPendingChanges(0);
          setTimeout(() => setSyncStatus("idle"), 2000);
        } catch (error) {
          setSyncStatus("error");
          setTimeout(() => setSyncStatus("idle"), 2000);
        }
      },
    });
  }, []);

  // ── Load persisted catalog on mount ───────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const [raw, ts] = await Promise.all([
          AsyncStorage.getItem(PRODUCTS_STORAGE_KEY),
          AsyncStorage.getItem(LAST_PULL_TS_KEY),
        ]);
        if (raw) {
          const saved: Product[] = JSON.parse(raw);
          if (saved.length > 0) setProducts(saved);
        }
        if (ts) setLastPulledAt(ts);
      } catch {
        // silently fall back to SAMPLE_PRODUCTS
      }
    })();
  }, []);

  // ── Persist catalog to AsyncStorage ───────────────────────────────────────
  const persistProducts = useCallback(async (updated: Product[]) => {
    try {
      await AsyncStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  }, []);

  // ── Merge pulled products into local catalog ───────────────────────────────
  const mergePulled = useCallback(
    (local: Product[], pulled: Product[]): { merged: Product[]; changed: number } => {
      if (pulled.length === 0) return { merged: local, changed: 0 };

      const map = new Map<number, Product>(local.map((p) => [p.id, p]));
      let changed = 0;

      for (const remote of pulled) {
        const existing = map.get(remote.id);
        const hasChanged =
          !existing ||
          existing.price !== remote.price ||
          existing.stock !== remote.stock ||
          existing.name !== remote.name;

        if (hasChanged) {
          // Preserve local fields (image, type, size) not tracked by InvenSync
          map.set(remote.id, {
            ...(existing ?? {}),
            ...remote,
          });
          changed++;
        }
      }

      return { merged: Array.from(map.values()), changed };
    },
    []
  );

  // ── Pull from InvenSync ────────────────────────────────────────────────────
  const pullFromInvenSync = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
    count: number;
  }> => {
    if (pullStatus === "pulling") {
      return { ok: false, message: "Pull en progreso", count: 0 };
    }

    setPullStatus("pulling");
    try {
      const pulled = await pullProducts();

      if (pulled.length === 0) {
        // InvenSync returned empty — no changes or not seeded yet
        setPullStatus("no_changes");
        setTimeout(() => setPullStatus("idle"), 2000);
        return {
          ok: true,
          message: "Sin cambios en InvenSync. Catálogo local actualizado.",
          count: 0,
        };
      }

      setProducts((prev) => {
        const { merged, changed } = mergePulled(prev, pulled);
        persistProducts(merged);
        setLastPullCount(changed);
        return merged;
      });

      const now = new Date().toISOString();
      setLastPulledAt(now);
      await AsyncStorage.setItem(LAST_PULL_TS_KEY, now);

      setPullStatus("success");
      setTimeout(() => setPullStatus("idle"), 3000);

      return {
        ok: true,
        message: `${pulled.length} productos recibidos desde InvenSync`,
        count: pulled.length,
      };
    } catch (err) {
      setPullStatus("error");
      setTimeout(() => setPullStatus("idle"), 3000);
      return {
        ok: false,
        message: `Error al conectar con InvenSync: ${err instanceof Error ? err.message : "desconocido"}`,
        count: 0,
      };
    }
  }, [pullStatus, mergePulled, persistProducts]);

  // ── Search helpers ─────────────────────────────────────────────────────────
  const searchProductsFn = useCallback(
    (query: string, category: Category = "Todos"): Product[] => {
      let base = category === "Todos" ? products : products.filter((p) => p.category === category);
      if (!query.trim()) return base;
      const q = query.toLowerCase();
      return base.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.barcode && p.barcode.toLowerCase().includes(q))
      );
    },
    [products]
  );

  const findByBarcode = useCallback(
    (barcode: string): Product | undefined => {
      const normalized = barcode.trim().toLowerCase();
      return products.find(
        (p) => p.barcode?.toLowerCase() === normalized
      );
    },
    [products]
  );

  // ── CRUD helpers with batch queue ──────────────────────────────────────────
  const updateProduct = useCallback(
    async (product: Product) => {
      setProducts((prev) => {
        const updated = prev.map((p) => (p.id === product.id ? product : p));
        persistProducts(updated);
        return updated;
      });

      // Queue for batch sync
      if (batchQueueRef.current) {
        batchQueueRef.current.add(`product_${product.id}`, product);
        setPendingChanges((prev) => prev + 1);
      }
    },
    [persistProducts]
  );

  const addProduct = useCallback(
    async (product: Product) => {
      setProducts((prev) => {
        const updated = [...prev, product];
        persistProducts(updated);
        return updated;
      });

      // Queue for batch sync
      if (batchQueueRef.current) {
        batchQueueRef.current.add(`product_${product.id}`, product);
        setPendingChanges((prev) => prev + 1);
      }
    },
    [persistProducts]
  );

  const deleteProduct = useCallback(
    async (productId: number) => {
      setProducts((prev) => {
        const updated = prev.filter((p) => p.id !== productId);
        persistProducts(updated);
        return updated;
      });

      // Queue for batch sync
      if (batchQueueRef.current) {
        batchQueueRef.current.add(`product_${productId}_delete`, { id: productId } as any);
        setPendingChanges((prev) => prev + 1);
      }
    },
    [persistProducts]
  );

  const flushPendingChanges = useCallback(async () => {
    if (batchQueueRef.current) {
      await batchQueueRef.current.flush();
    }
  }, []);

  return (
    <ProductsContext.Provider
      value={{
        products,
        pullStatus,
        lastPulledAt,
        lastPullCount,
        syncStatus,
        pendingChanges,
        pullFromInvenSync,
        searchProducts: searchProductsFn,
        findByBarcode,
        updateProduct,
        addProduct,
        deleteProduct,
        flushPendingChanges,
      }}
    >
      {children}
    </ProductsContext.Provider>
  );
}
