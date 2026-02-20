import { desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, InsertSale, InsertSaleItem, InsertProduct, users, sales, saleItems, products } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ─── Sales ───────────────────────────────────────────────────────────────────

export async function createSaleWithItems(
  sale: InsertSale,
  items: InsertSaleItem[]
): Promise<number | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create sale: database not available");
    return null;
  }
  try {
    const result = await db.insert(sales).values(sale);
    const saleId = (result as any).insertId as number;
    if (items.length > 0) {
      await db.insert(saleItems).values(items.map((i) => ({ ...i, saleId })));
    }
    return saleId;
  } catch (error) {
    console.error("[Database] Failed to create sale:", error);
    return null;
  }
}

export async function getRecentSales(limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(sales).orderBy(desc(sales.saleDate)).limit(limit);
}

export async function getSaleItems(saleId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(saleItems).where(eq(saleItems.saleId, saleId));
}

// ─── Products ─────────────────────────────────────────────────────────────────

export async function getProducts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).where(eq(products.active, true));
}

export async function upsertProduct(product: InsertProduct): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.insert(products).values(product).onDuplicateKeyUpdate({ set: product });
}

export async function updateProductStock(productId: number, newStock: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(products).set({ stock: newStock }).where(eq(products.id, productId));
}
