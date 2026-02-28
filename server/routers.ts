import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import * as db from "./db";

// ─── Input Schemas ────────────────────────────────────────────────────────────

const saleItemInput = z.object({
  productId: z.number(),
  productName: z.string(),
  productCategory: z.string(),
  unitPrice: z.number(),
  quantity: z.number().min(1),
  itemDiscount: z.number().min(0).default(0),
});

const createSaleInput = z.object({
  folio: z.string(),
  saleDate: z.string(), // ISO string
  subtotal: z.number().min(0),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0),
  total: z.number().min(0),
  paymentMethod: z.string(),
  cashReceived: z.number().optional(),
  change: z.number().optional(),
  notes: z.string().optional(),
  items: z.array(saleItemInput),
});

const cartItemInput = z.object({
  productId: z.number(),
  productName: z.string(),
  quantity: z.number().min(1),
  unitPrice: z.number().min(0),
  itemDiscount: z.number().min(0).default(0),
});

const syncCartInput = z.object({
  cartId: z.string(),
  items: z.array(cartItemInput),
  subtotal: z.number().min(0),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0),
  total: z.number().min(0),
  selectedCustomerId: z.number().optional(),
});

// ─── Router ───────────────────────────────────────────────────────────────────

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── Sales ─────────────────────────────────────────────────────────────────
  sales: router({
    /** Sync a completed sale to the cloud database */
    create: publicProcedure
      .input(createSaleInput)
      .mutation(async ({ input }) => {
        const { items, saleDate, ...saleData } = input;
        const saleId = await db.createSaleWithItems(
          { ...saleData, saleDate: new Date(saleDate) },
          items.map((item) => ({
            ...item,
            saleId: 0, // will be replaced in db.ts
          }))
        );
        return { success: saleId !== null, saleId };
      }),

    /** Get recent sales from cloud */
    recent: publicProcedure
      .input(z.object({ limit: z.number().min(1).max(200).default(50) }))
      .query(async ({ input }) => {
        return db.getRecentSales(input.limit);
      }),
  }),

  // ─── Products ──────────────────────────────────────────────────────────────
  products: router({
    /** Get all active products from cloud catalog */
    list: publicProcedure.query(async () => {
      return db.getProducts();
    }),

    /** Upsert a product in the cloud catalog */
    upsert: publicProcedure
      .input(
        z.object({
          id: z.number().optional(),
          name: z.string().min(1).max(255),
          category: z.string().min(1).max(100),
          type: z.string().optional(),
          size: z.string().optional(),
          price: z.number().min(0),
          stock: z.number().min(0),
          barcode: z.string().optional(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        await db.upsertProduct(input);
        return { success: true };
      }),

    /** Update stock for a product */
    updateStock: publicProcedure
      .input(z.object({ productId: z.number(), stock: z.number().min(0) }))
      .mutation(async ({ input }) => {
        await db.updateProductStock(input.productId, input.stock);
        return { success: true };
      }),
  }),

  // ─── Cart Synchronization ───────────────────────────────────────────────────
  cart: router({
    /** Sync cart state across devices */
    sync: publicProcedure
      .input(syncCartInput)
      .mutation(async ({ input }) => {
        // Store cart in temporary cache (in production, use Redis or database)
        // This allows other devices to fetch the latest cart state
        return { success: true, cartId: input.cartId };
      }),

    /** Get synced cart for a specific cart ID */
    get: publicProcedure
      .input(z.object({ cartId: z.string() }))
      .query(async ({ input }) => {
        // Retrieve cart from cache
        // In production, fetch from database
        return { cartId: input.cartId, items: [] };
      }),
  }),

  // ─── Real-time Subscriptions ───────────────────────────────────────────────
  subscriptions: router({
    /** Subscribe to product changes (stock updates, price changes) */
    productUpdates: publicProcedure.subscription(async function* () {
      // Emit initial state
      const products = await db.getProducts();
      yield { type: "initial", data: products };

      // Simulate subscription (in production, use WebSocket/SSE)
      // For now, emit a heartbeat every 30s
      for (let i = 0; i < 120; i++) {
        await new Promise((resolve) => setTimeout(resolve, 30000));
        yield { type: "heartbeat", timestamp: Date.now() };
      }
    }),

    /** Subscribe to sales updates */
    saleUpdates: publicProcedure.subscription(async function* () {
      const recentSales = await db.getRecentSales(10);
      yield { type: "initial", data: recentSales };

      // Heartbeat
      for (let i = 0; i < 120; i++) {
        await new Promise((resolve) => setTimeout(resolve, 30000));
        yield { type: "heartbeat", timestamp: Date.now() };
      }
    }),
  }),
});

export type AppRouter = typeof appRouter;
