/**
 * CustomersContext — Customer catalog with RFC validation and purchase history
 *
 * Manages a local customer catalog persisted in AsyncStorage.
 * Customers can be selected in the cart to pre-fill CFDI invoice data.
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

export interface Customer {
  id: string;
  name: string;
  rfc: string;
  email: string;
  phone: string;
  address: string;
  taxRegime: string; // Régimen fiscal SAT
  cfdiUse: string;   // Uso CFDI por defecto
  createdAt: string;
  totalPurchases: number;
  totalSpent: number;
}

export type CustomerFormData = Omit<Customer, "id" | "createdAt" | "totalPurchases" | "totalSpent">;

interface CustomersContextValue {
  customers: Customer[];
  selectedCustomer: Customer | null;
  selectCustomer: (customer: Customer | null) => void;
  addCustomer: (data: CustomerFormData) => Promise<{ ok: boolean; error?: string }>;
  updateCustomer: (id: string, data: Partial<CustomerFormData>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  recordPurchase: (customerId: string, amount: number) => Promise<void>;
  searchCustomers: (query: string) => Customer[];
  validateRFC: (rfc: string) => boolean;
}

// ─── RFC Validation ───────────────────────────────────────────────────────────

/**
 * Validates Mexican RFC format:
 * - Personas morales: 3 letters + 6 digits + 3 alphanumeric = 12 chars
 * - Personas físicas: 4 letters + 6 digits + 3 alphanumeric = 13 chars
 * - XAXX010101000 (público en general) and XEXX010101000 (extranjeros) are valid
 */
function validateRFC(rfc: string): boolean {
  if (!rfc) return false;
  const clean = rfc.trim().toUpperCase();
  // Generic RFC patterns
  const rfcMoral = /^[A-ZÑ&]{3}\d{6}[A-Z0-9]{3}$/;
  const rfcFisica = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/;
  return rfcMoral.test(clean) || rfcFisica.test(clean);
}

// ─── Sample Customers ─────────────────────────────────────────────────────────

const SAMPLE_CUSTOMERS: Customer[] = [
  {
    id: "c001",
    name: "Constructora Pérez SA de CV",
    rfc: "CPE980101ABC",
    email: "compras@constructoraperez.com",
    phone: "5512345678",
    address: "Av. Insurgentes Sur 1234, CDMX",
    taxRegime: "601",
    cfdiUse: "G03",
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    totalPurchases: 12,
    totalSpent: 45800,
  },
  {
    id: "c002",
    name: "Juan García López",
    rfc: "GALJ850215XY3",
    email: "juan.garcia@gmail.com",
    phone: "5598765432",
    address: "Calle Reforma 456, Guadalajara",
    taxRegime: "612",
    cfdiUse: "G01",
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    totalPurchases: 5,
    totalSpent: 12300,
  },
  {
    id: "c003",
    name: "Plomería Rápida SRL",
    rfc: "PRA010101B12",
    email: "facturacion@plomeriarapida.mx",
    phone: "5567891234",
    address: "Blvd. Díaz Ordaz 789, Monterrey",
    taxRegime: "601",
    cfdiUse: "G03",
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    totalPurchases: 8,
    totalSpent: 28900,
  },
];

const STORAGE_KEY = "@ferreteria_customers";

// ─── Context ──────────────────────────────────────────────────────────────────

const CustomersContext = createContext<CustomersContextValue | null>(null);

export function useCustomers() {
  const ctx = useContext(CustomersContext);
  if (!ctx) throw new Error("useCustomers must be used inside CustomersProvider");
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function CustomersProvider({ children }: { children: React.ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>(SAMPLE_CUSTOMERS);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Load persisted customers on mount
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved: Customer[] = JSON.parse(raw);
          if (saved.length > 0) setCustomers(saved);
        }
      } catch {
        // fall back to sample data
      }
    })();
  }, []);

  const persist = useCallback(async (updated: Customer[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  }, []);

  const addCustomer = useCallback(
    async (data: CustomerFormData): Promise<{ ok: boolean; error?: string }> => {
      const clean = data.rfc.trim().toUpperCase();
      if (!validateRFC(clean)) {
        return { ok: false, error: "RFC inválido. Verifica el formato (ej: XAXX010101000)" };
      }
      const duplicate = customers.find(
        (c) => c.rfc.toUpperCase() === clean
      );
      if (duplicate) {
        return { ok: false, error: `El RFC ya está registrado para: ${duplicate.name}` };
      }
      const newCustomer: Customer = {
        ...data,
        rfc: clean,
        id: `c${Date.now()}`,
        createdAt: new Date().toISOString(),
        totalPurchases: 0,
        totalSpent: 0,
      };
      const updated = [...customers, newCustomer];
      setCustomers(updated);
      await persist(updated);
      return { ok: true };
    },
    [customers, persist]
  );

  const updateCustomer = useCallback(
    async (id: string, data: Partial<CustomerFormData>) => {
      const updated = customers.map((c) =>
        c.id === id ? { ...c, ...data, rfc: data.rfc ? data.rfc.trim().toUpperCase() : c.rfc } : c
      );
      setCustomers(updated);
      await persist(updated);
    },
    [customers, persist]
  );

  const deleteCustomer = useCallback(
    async (id: string) => {
      const updated = customers.filter((c) => c.id !== id);
      setCustomers(updated);
      await persist(updated);
      if (selectedCustomer?.id === id) setSelectedCustomer(null);
    },
    [customers, persist, selectedCustomer]
  );

  const recordPurchase = useCallback(
    async (customerId: string, amount: number) => {
      const updated = customers.map((c) =>
        c.id === customerId
          ? {
              ...c,
              totalPurchases: c.totalPurchases + 1,
              totalSpent: c.totalSpent + amount,
            }
          : c
      );
      setCustomers(updated);
      await persist(updated);
    },
    [customers, persist]
  );

  const searchCustomers = useCallback(
    (query: string): Customer[] => {
      if (!query.trim()) return customers;
      const q = query.toLowerCase();
      return customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.rfc.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.includes(q)
      );
    },
    [customers]
  );

  return (
    <CustomersContext.Provider
      value={{
        customers,
        selectedCustomer,
        selectCustomer: setSelectedCustomer,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        recordPurchase,
        searchCustomers,
        validateRFC,
      }}
    >
      {children}
    </CustomersContext.Provider>
  );
}
