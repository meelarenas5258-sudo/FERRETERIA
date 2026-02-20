import {
  boolean,
  decimal,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

// ─── Users ────────────────────────────────────────────────────────────────────

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Products ─────────────────────────────────────────────────────────────────

export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  type: varchar("type", { length: 100 }),
  size: varchar("size", { length: 100 }),
  /** Price in centavos (MXN × 100) */
  price: int("price").notNull(),
  stock: int("stock").notNull().default(0),
  barcode: varchar("barcode", { length: 100 }),
  description: text("description"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DbProduct = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

// ─── Sales ────────────────────────────────────────────────────────────────────

export const sales = mysqlTable("sales", {
  id: int("id").autoincrement().primaryKey(),
  folio: varchar("folio", { length: 20 }).notNull().unique(),
  /** ISO date string */
  saleDate: timestamp("saleDate").defaultNow().notNull(),
  /** Subtotal after discounts, before IVA — in centavos */
  subtotal: int("subtotal").notNull(),
  /** Total discount applied — in centavos */
  discount: int("discount").notNull().default(0),
  /** IVA 16% — in centavos */
  tax: int("tax").notNull(),
  /** Final total — in centavos */
  total: int("total").notNull(),
  paymentMethod: varchar("paymentMethod", { length: 50 }).notNull(),
  cashReceived: int("cashReceived"),
  change: int("change"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DbSale = typeof sales.$inferSelect;
export type InsertSale = typeof sales.$inferInsert;

// ─── Sale Items ───────────────────────────────────────────────────────────────

export const saleItems = mysqlTable("sale_items", {
  id: int("id").autoincrement().primaryKey(),
  saleId: int("saleId").notNull(),
  productId: int("productId").notNull(),
  productName: varchar("productName", { length: 255 }).notNull(),
  productCategory: varchar("productCategory", { length: 100 }).notNull(),
  /** Unit price at time of sale — in centavos */
  unitPrice: int("unitPrice").notNull(),
  quantity: int("quantity").notNull(),
  /** Per-item discount — in centavos */
  itemDiscount: int("itemDiscount").notNull().default(0),
});

export type DbSaleItem = typeof saleItems.$inferSelect;
export type InsertSaleItem = typeof saleItems.$inferInsert;
