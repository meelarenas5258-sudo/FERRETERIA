/**
 * InvenSync Integration
 * Connects the Ferretería POS mobile app to the InvenSync web dashboard
 * at https://inv-sync-y67uteyo.manus.space
 *
 * Architecture:
 * - sync.push  → Mobile sends products/sales to InvenSync (POST)
 * - sync.pull  → Mobile fetches changes from InvenSync (GET)
 * - WebSocket  → InvenSync broadcasts real-time updates to all clients
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Product } from "@/contexts/CartContext";
import type { SaleRecord } from "@/contexts/SalesHistoryContext";

// ─── Config ──────────────────────────────────────────────────────────────────

export const INVENSYNC_URL = "https://inv-sync-y67uteyo.manus.space";
export const INVENSYNC_API = `${INVENSYNC_URL}/api/trpc`;
export const DEVICE_ID = "ferreteria-pos-mobile";

const LAST_PULL_KEY = "@invensync_last_pull";
const SYNC_QUEUE_KEY = "@invensync_queue";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SyncRecord {
  id: string | number;
  data: Record<string, unknown>;
  updatedAt: string;
  deviceId?: string;
}

export interface SyncResult {
  accepted: string[];
  rejected: string[];
}

export interface InvenSyncProduct {
  id: number;
  name: string;
  price: number;
  stock: number;
  category: string;
  sku?: string;
  minStock?: number;
  description?: string;
  updatedAt?: string;
}

export type SyncStatus = "idle" | "syncing" | "success" | "error" | "offline";

// ─── HTTP helpers ─────────────────────────────────────────────────────────────

async function trpcGet<T>(procedure: string, input: unknown): Promise<T> {
  const encoded = encodeURIComponent(JSON.stringify({ json: input }));
  const res = await fetch(`${INVENSYNC_API}/${procedure}?input=${encoded}`, {
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  if (body.error) throw new Error(body.error.json?.message ?? "tRPC error");
  return body.result.data.json as T;
}

async function trpcPost<T>(procedure: string, input: unknown): Promise<T> {
  const res = await fetch(`${INVENSYNC_API}/${procedure}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ json: input }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  if (body.error) throw new Error(body.error.json?.message ?? "tRPC error");
  return body.result.data.json as T;
}

// ─── Push helpers ─────────────────────────────────────────────────────────────

/**
 * Push a batch of products to InvenSync.
 * Maps local Product format to InvenSync schema.
 */
export async function pushProducts(products: Product[]): Promise<SyncResult> {
  const records: SyncRecord[] = products.map((p) => ({
    id: p.id,
    data: {
      name: p.name,
      price: Math.round(p.price / 100), // InvenSync stores prices in pesos, not centavos
      stock: p.stock,
      category: p.category,
      sku: p.barcode ?? `FERR${String(p.id).padStart(6, "0")}`,
      minStock: 3,
      description: p.description ?? "",
    },
    updatedAt: new Date().toISOString(),
    deviceId: DEVICE_ID,
  }));

  return trpcPost<SyncResult>("sync.push", { entity: "products", records });
}

/**
 * Push a completed sale to InvenSync.
 * Maps local SaleRecord format to InvenSync sales schema.
 */
export async function pushSale(sale: SaleRecord): Promise<SyncResult> {
  const record: SyncRecord = {
    id: sale.id,
    data: {
      folio: sale.folio,
      total: Math.round(sale.total / 100),       // pesos
      subtotal: Math.round(sale.subtotal / 100),
      tax: Math.round(sale.tax / 100),
      discount: Math.round(sale.discount / 100),
      paymentMethod: sale.paymentMethod,
      saleDate: sale.date,
      deviceId: DEVICE_ID,
      items: sale.items.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        unitPrice: Math.round(item.product.price / 100),
        productName: item.product.name,
      })),
    },
    updatedAt: sale.date,
    deviceId: DEVICE_ID,
  };

  return trpcPost<SyncResult>("sync.push", { entity: "sales", records: [record] });
}

// ─── Pull helpers ─────────────────────────────────────────────────────────────

/**
 * Pull products from InvenSync that changed since last pull.
 * Returns them mapped to local Product format.
 */
export async function pullProducts(): Promise<Product[]> {
  const since =
    (await AsyncStorage.getItem(LAST_PULL_KEY + "_products")) ??
    "1970-01-01T00:00:00Z";

  const records = await trpcGet<InvenSyncProduct[]>("sync.pull", {
    entity: "products",
    since,
  });

  if (records.length > 0) {
    await AsyncStorage.setItem(
      LAST_PULL_KEY + "_products",
      new Date().toISOString()
    );
  }

  return records.map((r) => ({
    id: r.id,
    name: r.name,
    price: Math.round(r.price * 100), // convert pesos → centavos
    stock: r.stock,
    category: r.category,
    barcode: r.sku,
    description: r.description,
  }));
}

/**
 * Get dashboard stats from InvenSync.
 */
export async function getInvenSyncStats() {
  return trpcGet<{
    todaySales: number;
    todayRevenue: number;
    totalProducts: number;
    lowStockCount: number;
    totalRevenue: number;
  }>("stats.dashboard", {});
}

// ─── Offline Queue ────────────────────────────────────────────────────────────

interface QueueItem {
  type: "product" | "sale";
  payload: Product | SaleRecord;
  queuedAt: string;
}

export async function enqueueSync(
  type: "product" | "sale",
  payload: Product | SaleRecord
) {
  const raw = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
  const queue: QueueItem[] = raw ? JSON.parse(raw) : [];
  queue.push({ type, payload, queuedAt: new Date().toISOString() });
  await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
}

export async function flushSyncQueue(): Promise<{
  flushed: number;
  errors: number;
}> {
  const raw = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
  if (!raw) return { flushed: 0, errors: 0 };
  const queue: QueueItem[] = JSON.parse(raw);
  if (queue.length === 0) return { flushed: 0, errors: 0 };

  let flushed = 0;
  let errors = 0;
  const remaining: QueueItem[] = [];

  for (const item of queue) {
    try {
      if (item.type === "product") {
        await pushProducts([item.payload as Product]);
      } else {
        await pushSale(item.payload as SaleRecord);
      }
      flushed++;
    } catch {
      errors++;
      remaining.push(item);
    }
  }

  await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(remaining));
  return { flushed, errors };
}

/**
 * Check if InvenSync is reachable.
 */
export async function checkInvenSyncHealth(): Promise<boolean> {
  try {
    await trpcGet("stats.dashboard", {});
    return true;
  } catch {
    return false;
  }
}
