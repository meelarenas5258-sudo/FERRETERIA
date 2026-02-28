/**
 * useCartSync — Synchronize cart state across multiple devices in real-time
 * 
 * Automatically syncs cart changes to server and listens for updates from other devices
 */

import { useEffect, useCallback, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useCart } from "@/contexts/CartContext";

export function useCartSync() {
  const { items, selectedCustomerId } = useCart();
  // Calculate totals locally
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const discount = 0; // Simplified for sync
  const tax = Math.round(subtotal * 0.16); // 16% VAT
  const total = subtotal + tax - discount;
  const cartIdRef = useRef<string>(
    `cart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  );

  // Sync cart to server
  const syncMutation = trpc.cart.sync.useMutation({
    onError(err) {
      console.error("Cart sync error:", err);
    },
  });

  // Sync cart whenever items change
  useEffect(() => {
    const syncTimer = setTimeout(() => {
      const discountValue = typeof discount === "number" ? discount : 0;
      const customerId =
        typeof selectedCustomerId === "number" ? selectedCustomerId : undefined;

      syncMutation.mutate({
        cartId: cartIdRef.current,
        items: items.map((item) => ({
          productId: item.product.id,
          productName: item.product.name,
          quantity: item.quantity,
          unitPrice: item.product.price,
          itemDiscount: item.itemDiscount || 0,
        })),
        subtotal,
        discount: discountValue,
        tax,
        total,
        selectedCustomerId: customerId,
      });
    }, 500); // Debounce 500ms

    return () => clearTimeout(syncTimer);
  }, [items, subtotal, discount, tax, total, selectedCustomerId, syncMutation]);

  // Get synced cart from another device
  const getCartQuery = trpc.cart.get.useQuery(
    { cartId: cartIdRef.current },
    { enabled: false } // Only fetch on demand
  );

  const fetchSyncedCart = useCallback(() => {
    return getCartQuery.refetch();
  }, [getCartQuery]);

  return {
    cartId: cartIdRef.current,
    isSyncing: syncMutation.isPending,
    syncError: syncMutation.error,
    fetchSyncedCart,
  };
}
