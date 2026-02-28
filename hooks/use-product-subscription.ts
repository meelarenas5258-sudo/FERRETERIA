/**
 * useProductSubscription — Subscribe to real-time product updates
 * 
 * Listens for product changes (stock, price) from server and updates local state
 */

import React from "react";
import { trpc } from "@/lib/trpc";

export function useProductSubscription() {
  const [products, setProducts] = React.useState<any[]>([]);
  const [isSubscribed, setIsSubscribed] = React.useState(false);

  // Subscribe to product updates
  trpc.subscriptions.productUpdates.useSubscription(undefined, {
    onData(update: any) {
      if (update.type === "initial" && update.data) {
        setProducts(update.data);
        setIsSubscribed(true);
      } else if (update.type === "heartbeat") {
        setIsSubscribed(true);
      }
    },
    onError(err: any) {
      console.error("Product subscription error:", err);
      setIsSubscribed(false);
    },
  });

  return { products, isSubscribed };
}

export function useSalesSubscription() {
  const [sales, setSales] = React.useState<any[]>([]);
  const [isSubscribed, setIsSubscribed] = React.useState(false);

  trpc.subscriptions.saleUpdates.useSubscription(undefined, {
    onData(update: any) {
      if (update.type === "initial" && update.data) {
        setSales(update.data);
        setIsSubscribed(true);
      } else if (update.type === "sale_created" && update.data) {
        setSales((prev) => [update.data, ...prev]);
      } else if (update.type === "heartbeat") {
        setIsSubscribed(true);
      }
    },
    onError(err: any) {
      console.error("Sales subscription error:", err);
      setIsSubscribed(false);
    },
  });

  return { sales, isSubscribed };
}
