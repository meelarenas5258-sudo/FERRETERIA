import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { CartItem } from "./CartContext";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface SaleRecord {
  id: string;           // UUID-like folio
  folio: string;        // Human-readable folio e.g. "VTA-000042"
  date: string;         // ISO date string
  items: CartItem[];
  subtotal: number;     // in cents
  discount: number;     // in cents (global discount applied)
  tax: number;          // in cents (IVA 16%)
  total: number;        // in cents
  paymentMethod: string;
  cashReceived?: number; // in cents, for cash payments
  change?: number;       // in cents
  notes?: string;
  synced: boolean;      // whether synced to cloud
}

interface SalesHistoryState {
  sales: SaleRecord[];
  isLoaded: boolean;
  nextFolioNumber: number;
}

type SalesHistoryAction =
  | { type: "LOAD"; sales: SaleRecord[]; nextFolioNumber: number }
  | { type: "ADD_SALE"; sale: SaleRecord; nextFolioNumber: number }
  | { type: "MARK_SYNCED"; id: string };

interface SalesHistoryContextValue {
  sales: SaleRecord[];
  isLoaded: boolean;
  addSale: (sale: Omit<SaleRecord, "id" | "folio" | "synced">) => Promise<SaleRecord>;
  markSynced: (id: string) => void;
  getSaleById: (id: string) => SaleRecord | undefined;
  todaySales: SaleRecord[];
  todayTotal: number;
  weekTotal: number;
  monthTotal: number;
}

// ─── Storage Key ─────────────────────────────────────────────────────────────

const SALES_KEY = "@ferreteria_pos_sales";
const FOLIO_KEY = "@ferreteria_pos_folio_counter";

// ─── Reducer ─────────────────────────────────────────────────────────────────

function reducer(state: SalesHistoryState, action: SalesHistoryAction): SalesHistoryState {
  switch (action.type) {
    case "LOAD":
      return { ...state, sales: action.sales, isLoaded: true, nextFolioNumber: action.nextFolioNumber };
    case "ADD_SALE":
      return {
        ...state,
        sales: [action.sale, ...state.sales],
        nextFolioNumber: action.nextFolioNumber,
      };
    case "MARK_SYNCED":
      return {
        ...state,
        sales: state.sales.map((s) => (s.id === action.id ? { ...s, synced: true } : s)),
      };
    default:
      return state;
  }
}

// ─── Context ─────────────────────────────────────────────────────────────────

const SalesHistoryContext = createContext<SalesHistoryContextValue | null>(null);

export function SalesHistoryProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    sales: [],
    isLoaded: false,
    nextFolioNumber: 1,
  });

  // Load from AsyncStorage on mount
  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(SALES_KEY),
      AsyncStorage.getItem(FOLIO_KEY),
    ]).then(([salesData, folioData]) => {
      const sales: SaleRecord[] = salesData ? JSON.parse(salesData) : [];
      const nextFolioNumber = folioData ? parseInt(folioData, 10) : 1;
      dispatch({ type: "LOAD", sales, nextFolioNumber });
    });
  }, []);

  const addSale = useCallback(
    async (saleData: Omit<SaleRecord, "id" | "folio" | "synced">): Promise<SaleRecord> => {
      const folioNumber = state.nextFolioNumber;
      const folio = `VTA-${String(folioNumber).padStart(6, "0")}`;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const sale: SaleRecord = { ...saleData, id, folio, synced: false };

      const nextFolioNumber = folioNumber + 1;
      const updatedSales = [sale, ...state.sales];

      await Promise.all([
        AsyncStorage.setItem(SALES_KEY, JSON.stringify(updatedSales)),
        AsyncStorage.setItem(FOLIO_KEY, String(nextFolioNumber)),
      ]);

      dispatch({ type: "ADD_SALE", sale, nextFolioNumber });
      return sale;
    },
    [state.sales, state.nextFolioNumber]
  );

  const getSaleById = useCallback(
    (id: string) => state.sales.find((s) => s.id === id),
    [state.sales]
  );

  const markSynced = useCallback(
    async (id: string) => {
      dispatch({ type: "MARK_SYNCED", id });
      // Persist updated synced state
      const updated = state.sales.map((s) => (s.id === id ? { ...s, synced: true } : s));
      await AsyncStorage.setItem(SALES_KEY, JSON.stringify(updated));
    },
    [state.sales]
  );

  // ─── Derived stats ───────────────────────────────────────────────────────

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const todaySales = useMemo(
    () => state.sales.filter((s) => s.date.startsWith(todayStr)),
    [state.sales, todayStr]
  );

  const todayTotal = useMemo(
    () => todaySales.reduce((sum, s) => sum + s.total, 0),
    [todaySales]
  );

  const weekTotal = useMemo(
    () => state.sales.filter((s) => s.date >= weekAgo).reduce((sum, s) => sum + s.total, 0),
    [state.sales, weekAgo]
  );

  const monthTotal = useMemo(
    () => state.sales.filter((s) => s.date >= monthAgo).reduce((sum, s) => sum + s.total, 0),
    [state.sales, monthAgo]
  );

  const value: SalesHistoryContextValue = {
    sales: state.sales,
    isLoaded: state.isLoaded,
    addSale,
    markSynced,
    getSaleById,
    todaySales,
    todayTotal,
    weekTotal,
    monthTotal,
  };

  return (
    <SalesHistoryContext.Provider value={value}>
      {children}
    </SalesHistoryContext.Provider>
  );
}

export function useSalesHistory() {
  const ctx = useContext(SalesHistoryContext);
  if (!ctx) throw new Error("useSalesHistory must be used inside SalesHistoryProvider");
  return ctx;
}
