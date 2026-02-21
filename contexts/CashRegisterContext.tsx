/**
 * CashRegisterContext — Daily cash register with shift open/close and PDF report
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CashSale {
  id: string;
  folio: string;
  amount: number;
  paymentMethod: "efectivo" | "tarjeta" | "transferencia";
  timestamp: string;
}

export interface Shift {
  id: string;
  openedAt: string;
  closedAt: string | null;
  openingFund: number;
  closingCash: number | null;
  cashSales: CashSale[];
  cardSales: CashSale[];
  transferSales: CashSale[];
  withdrawals: number;
  notes: string;
  status: "open" | "closed";
}

interface CashRegisterContextValue {
  activeShift: Shift | null;
  shiftHistory: Shift[];
  isOpen: boolean;
  openShift: (fund: number) => Promise<void>;
  closeShift: (closingCash: number, notes: string) => Promise<Shift>;
  recordSale: (sale: CashSale) => Promise<void>;
  addWithdrawal: (amount: number) => Promise<void>;
  /** Computed totals for active shift */
  totals: {
    cashSalesTotal: number;
    cardSalesTotal: number;
    transferSalesTotal: number;
    totalSales: number;
    expectedCash: number;
    difference: number | null;
  };
}

const STORAGE_KEY = "@ferreteria_cash_register";

// ─── Context ──────────────────────────────────────────────────────────────────

const CashRegisterContext = createContext<CashRegisterContextValue | null>(null);

export function useCashRegister() {
  const ctx = useContext(CashRegisterContext);
  if (!ctx) throw new Error("useCashRegister must be used inside CashRegisterProvider");
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function CashRegisterProvider({ children }: { children: React.ReactNode }) {
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [shiftHistory, setShiftHistory] = useState<Shift[]>([]);

  // Load persisted data on mount
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const data = JSON.parse(raw) as { active: Shift | null; history: Shift[] };
          setActiveShift(data.active);
          setShiftHistory(data.history ?? []);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const persist = useCallback(async (active: Shift | null, history: Shift[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ active, history }));
    } catch {
      // ignore
    }
  }, []);

  const openShift = useCallback(async (fund: number) => {
    const shift: Shift = {
      id: `shift_${Date.now()}`,
      openedAt: new Date().toISOString(),
      closedAt: null,
      openingFund: fund,
      closingCash: null,
      cashSales: [],
      cardSales: [],
      transferSales: [],
      withdrawals: 0,
      notes: "",
      status: "open",
    };
    setActiveShift(shift);
    await persist(shift, shiftHistory);
  }, [shiftHistory, persist]);

  const closeShift = useCallback(async (closingCash: number, notes: string): Promise<Shift> => {
    if (!activeShift) throw new Error("No hay turno activo");
    const closed: Shift = {
      ...activeShift,
      closedAt: new Date().toISOString(),
      closingCash,
      notes,
      status: "closed",
    };
    const newHistory = [closed, ...shiftHistory];
    setActiveShift(null);
    setShiftHistory(newHistory);
    await persist(null, newHistory);
    return closed;
  }, [activeShift, shiftHistory, persist]);

  const recordSale = useCallback(async (sale: CashSale) => {
    if (!activeShift) return;
    const updated: Shift = {
      ...activeShift,
      cashSales: sale.paymentMethod === "efectivo" ? [...activeShift.cashSales, sale] : activeShift.cashSales,
      cardSales: sale.paymentMethod === "tarjeta" ? [...activeShift.cardSales, sale] : activeShift.cardSales,
      transferSales: sale.paymentMethod === "transferencia" ? [...activeShift.transferSales, sale] : activeShift.transferSales,
    };
    setActiveShift(updated);
    await persist(updated, shiftHistory);
  }, [activeShift, shiftHistory, persist]);

  const addWithdrawal = useCallback(async (amount: number) => {
    if (!activeShift) return;
    const updated: Shift = { ...activeShift, withdrawals: activeShift.withdrawals + amount };
    setActiveShift(updated);
    await persist(updated, shiftHistory);
  }, [activeShift, shiftHistory, persist]);

  // Computed totals
  const totals = React.useMemo(() => {
    if (!activeShift) {
      return { cashSalesTotal: 0, cardSalesTotal: 0, transferSalesTotal: 0, totalSales: 0, expectedCash: 0, difference: null };
    }
    const cashSalesTotal = activeShift.cashSales.reduce((s, x) => s + x.amount, 0);
    const cardSalesTotal = activeShift.cardSales.reduce((s, x) => s + x.amount, 0);
    const transferSalesTotal = activeShift.transferSales.reduce((s, x) => s + x.amount, 0);
    const totalSales = cashSalesTotal + cardSalesTotal + transferSalesTotal;
    const expectedCash = activeShift.openingFund + cashSalesTotal - activeShift.withdrawals;
    const difference = activeShift.closingCash !== null ? activeShift.closingCash - expectedCash : null;
    return { cashSalesTotal, cardSalesTotal, transferSalesTotal, totalSales, expectedCash, difference };
  }, [activeShift]);

  return (
    <CashRegisterContext.Provider
      value={{
        activeShift,
        shiftHistory,
        isOpen: activeShift !== null,
        openShift,
        closeShift,
        recordSale,
        addWithdrawal,
        totals,
      }}
    >
      {children}
    </CashRegisterContext.Provider>
  );
}
