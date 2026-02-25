import React, { createContext, useContext, useEffect, useReducer, useCallback, useMemo } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Product {
  id: number;
  name: string;
  category: string;
  type?: string;
  size?: string;
  price: number; // in cents (centavos)
  stock: number;
  image?: string;
  description?: string;
  barcode?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  /** Per-item discount in cents (applied before global discount) */
  itemDiscount?: number;
}

export type DiscountType = "percent" | "amount";

export interface Discount {
  type: DiscountType;
  value: number; // percent 0-100 OR amount in cents
  code?: string; // optional promo code label
}

interface CartState {
  items: CartItem[];
  discount: Discount | null;
  selectedCustomerId: string | null;
  isLoaded: boolean;
}

type CartAction =
  | { type: "ADD_ITEM"; product: Product }
  | { type: "REMOVE_ITEM"; productId: number }
  | { type: "UPDATE_QUANTITY"; productId: number; quantity: number }
  | { type: "SET_ITEM_DISCOUNT"; productId: number; discount: number }
  | { type: "SET_GLOBAL_DISCOUNT"; discount: Discount | null }
  | { type: "SET_CUSTOMER"; customerId: string | null }
  | { type: "CLEAR_CART" }
  | { type: "LOAD_CART"; items: CartItem[]; discount: Discount | null; selectedCustomerId?: string | null };

// ─── Reducer ─────────────────────────────────────────────────────────────────

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD_ITEM": {
      const existingIndex = state.items.findIndex(
        (item) => item.product.id === action.product.id
      );
      if (existingIndex >= 0) {
        const updatedItems = [...state.items];
        updatedItems[existingIndex] = {
          ...updatedItems[existingIndex],
          quantity: updatedItems[existingIndex].quantity + 1,
        };
        return { ...state, items: updatedItems };
      }
      return {
        ...state,
        items: [...state.items, { product: action.product, quantity: 1 }],
      };
    }
    case "REMOVE_ITEM":
      return {
        ...state,
        items: state.items.filter((item) => item.product.id !== action.productId),
      };
    case "UPDATE_QUANTITY": {
      if (action.quantity <= 0) {
        return {
          ...state,
          items: state.items.filter((item) => item.product.id !== action.productId),
        };
      }
      return {
        ...state,
        items: state.items.map((item) =>
          item.product.id === action.productId
            ? { ...item, quantity: action.quantity }
            : item
        ),
      };
    }
    case "SET_ITEM_DISCOUNT":
      return {
        ...state,
        items: state.items.map((item) =>
          item.product.id === action.productId
            ? { ...item, itemDiscount: action.discount }
            : item
        ),
      };
    case "SET_GLOBAL_DISCOUNT":
      return { ...state, discount: action.discount };
    case "SET_CUSTOMER":
      return { ...state, selectedCustomerId: action.customerId };
    case "CLEAR_CART":
      return { ...state, items: [], discount: null, selectedCustomerId: null };
    case "LOAD_CART":
      return { ...state, items: action.items, discount: action.discount, selectedCustomerId: action.selectedCustomerId ?? null, isLoaded: true };
    default:
      return state;
  }
}

// ─── Context Value ────────────────────────────────────────────────────────────

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;       // sum of (price * qty) for all items, before discounts
  itemDiscountTotal: number; // sum of per-item discounts
  globalDiscount: number; // global discount amount in cents
  discountTotal: number;  // total discount (item + global) in cents
  discountedSubtotal: number; // subtotal after all discounts
  tax: number;            // IVA 16% on discountedSubtotal
  total: number;          // discountedSubtotal + tax
  discount: Discount | null;
  selectedCustomerId: string | null;
  addToCart: (product: Product) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  setItemDiscount: (productId: number, discountCents: number) => void;
  setGlobalDiscount: (discount: Discount | null) => void;
  setSelectedCustomer: (customerId: string | null) => void;
  clearCart: () => void;
  isInCart: (productId: number) => boolean;
  getItemQuantity: (productId: number) => number;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

const CartContext = createContext<CartContextValue | null>(null);
const CART_STORAGE_KEY = "@ferreteria_pos_cart_v2";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, {
    items: [],
    discount: null,
    selectedCustomerId: null,
    isLoaded: false,
  });

  // Load from AsyncStorage on mount
  useEffect(() => {
    AsyncStorage.getItem(CART_STORAGE_KEY).then((data) => {
      if (data) {
        try {
          const parsed = JSON.parse(data) as { items: CartItem[]; discount: Discount | null; selectedCustomerId?: string | null };
          dispatch({ type: "LOAD_CART", items: parsed.items ?? [], discount: parsed.discount ?? null, selectedCustomerId: parsed.selectedCustomerId ?? null });
        } catch {
          dispatch({ type: "LOAD_CART", items: [], discount: null });
        }
      } else {
        dispatch({ type: "LOAD_CART", items: [], discount: null });
      }
    });
  }, []);

  // Persist to AsyncStorage whenever cart changes
  useEffect(() => {
    if (state.isLoaded) {
      AsyncStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify({ items: state.items, discount: state.discount, selectedCustomerId: state.selectedCustomerId })
      );
    }
  }, [state.items, state.discount, state.selectedCustomerId, state.isLoaded]);

  // ─── Actions ───────────────────────────────────────────────────────────────

  const addToCart = useCallback((product: Product) => {
    dispatch({ type: "ADD_ITEM", product });
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    dispatch({ type: "REMOVE_ITEM", productId });
  }, []);

  const updateQuantity = useCallback((productId: number, quantity: number) => {
    dispatch({ type: "UPDATE_QUANTITY", productId, quantity });
  }, []);

  const setItemDiscount = useCallback((productId: number, discountCents: number) => {
    dispatch({ type: "SET_ITEM_DISCOUNT", productId, discount: discountCents });
  }, []);

  const setGlobalDiscount = useCallback((discount: Discount | null) => {
    dispatch({ type: "SET_GLOBAL_DISCOUNT", discount });
  }, []);

  const setSelectedCustomer = useCallback((customerId: string | null) => {
    dispatch({ type: "SET_CUSTOMER", customerId });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR_CART" });
  }, []);

  const isInCart = useCallback(
    (productId: number) => state.items.some((item) => item.product.id === productId),
    [state.items]
  );

  const getItemQuantity = useCallback(
    (productId: number) =>
      state.items.find((item) => item.product.id === productId)?.quantity ?? 0,
    [state.items]
  );

  // ─── Calculations ──────────────────────────────────────────────────────────

  const subtotal = useMemo(
    () => state.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [state.items]
  );

  const itemDiscountTotal = useMemo(
    () => state.items.reduce((sum, item) => sum + (item.itemDiscount ?? 0) * item.quantity, 0),
    [state.items]
  );

  const globalDiscount = useMemo(() => {
    if (!state.discount) return 0;
    const base = subtotal - itemDiscountTotal;
    if (state.discount.type === "percent") {
      return Math.round(base * (state.discount.value / 100));
    }
    return Math.min(state.discount.value, base);
  }, [state.discount, subtotal, itemDiscountTotal]);

  const discountTotal = itemDiscountTotal + globalDiscount;
  const discountedSubtotal = Math.max(0, subtotal - discountTotal);
  const tax = Math.round(discountedSubtotal * 0.16);
  const total = discountedSubtotal + tax;
  const itemCount = useMemo(
    () => state.items.reduce((sum, item) => sum + item.quantity, 0),
    [state.items]
  );

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        itemCount,
        subtotal,
        itemDiscountTotal,
        globalDiscount,
        discountTotal,
        discountedSubtotal,
        tax,
        total,
        discount: state.discount,
        selectedCustomerId: state.selectedCustomerId,
        addToCart,
        removeFromCart,
        updateQuantity,
        setItemDiscount,
        setGlobalDiscount,
        setSelectedCustomer,
        clearCart,
        isInCart,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
