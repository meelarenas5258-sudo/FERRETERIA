import { describe, it, expect, beforeEach } from "vitest";

// ─── CartContext Logic Tests ───────────────────────────────────────────────

interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
}

interface CartItem {
  product: Product;
  quantity: number;
}

type CartAction =
  | { type: "ADD_ITEM"; product: Product }
  | { type: "REMOVE_ITEM"; productId: number }
  | { type: "UPDATE_QUANTITY"; productId: number; quantity: number }
  | { type: "CLEAR_CART" };

function cartReducer(items: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "ADD_ITEM": {
      const existingIndex = items.findIndex((item) => item.product.id === action.product.id);
      if (existingIndex >= 0) {
        const updated = [...items];
        updated[existingIndex] = { ...updated[existingIndex], quantity: updated[existingIndex].quantity + 1 };
        return updated;
      }
      return [...items, { product: action.product, quantity: 1 }];
    }
    case "REMOVE_ITEM":
      return items.filter((item) => item.product.id !== action.productId);
    case "UPDATE_QUANTITY":
      if (action.quantity <= 0) return items.filter((item) => item.product.id !== action.productId);
      return items.map((item) =>
        item.product.id === action.productId ? { ...item, quantity: action.quantity } : item
      );
    case "CLEAR_CART":
      return [];
    default:
      return items;
  }
}

function calculateTotals(items: CartItem[]) {
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const tax = Math.round(subtotal * 0.16);
  const total = subtotal + tax;
  return { subtotal, tax, total };
}

const sampleProduct: Product = {
  id: 1,
  name: "Llave de paso 1/2\" Urrea",
  category: "Plomería",
  price: 18900,
  stock: 45,
};

const sampleProduct2: Product = {
  id: 2,
  name: "Tubo PVC 1/2\" x 6m",
  category: "PVC",
  price: 8500,
  stock: 120,
};

describe("CartContext Reducer", () => {
  let items: CartItem[];

  beforeEach(() => {
    items = [];
  });

  it("should add a new product to an empty cart", () => {
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct });
    expect(items).toHaveLength(1);
    expect(items[0].product.id).toBe(1);
    expect(items[0].quantity).toBe(1);
  });

  it("should increment quantity when adding an existing product", () => {
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct });
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct });
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(2);
  });

  it("should add multiple different products", () => {
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct });
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct2 });
    expect(items).toHaveLength(2);
  });

  it("should remove a product from the cart", () => {
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct });
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct2 });
    items = cartReducer(items, { type: "REMOVE_ITEM", productId: 1 });
    expect(items).toHaveLength(1);
    expect(items[0].product.id).toBe(2);
  });

  it("should update quantity of a product", () => {
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct });
    items = cartReducer(items, { type: "UPDATE_QUANTITY", productId: 1, quantity: 5 });
    expect(items[0].quantity).toBe(5);
  });

  it("should remove product when quantity is set to 0", () => {
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct });
    items = cartReducer(items, { type: "UPDATE_QUANTITY", productId: 1, quantity: 0 });
    expect(items).toHaveLength(0);
  });

  it("should clear all items from the cart", () => {
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct });
    items = cartReducer(items, { type: "ADD_ITEM", product: sampleProduct2 });
    items = cartReducer(items, { type: "CLEAR_CART" });
    expect(items).toHaveLength(0);
  });
});

describe("Cart Totals Calculation", () => {
  it("should calculate correct subtotal for single item", () => {
    const items: CartItem[] = [{ product: sampleProduct, quantity: 1 }];
    const { subtotal } = calculateTotals(items);
    expect(subtotal).toBe(18900);
  });

  it("should calculate correct subtotal for multiple quantities", () => {
    const items: CartItem[] = [{ product: sampleProduct, quantity: 3 }];
    const { subtotal } = calculateTotals(items);
    expect(subtotal).toBe(56700);
  });

  it("should calculate 16% IVA correctly", () => {
    const items: CartItem[] = [{ product: sampleProduct, quantity: 1 }];
    const { tax } = calculateTotals(items);
    expect(tax).toBe(Math.round(18900 * 0.16));
  });

  it("should calculate total as subtotal + tax", () => {
    const items: CartItem[] = [{ product: sampleProduct, quantity: 1 }];
    const { subtotal, tax, total } = calculateTotals(items);
    expect(total).toBe(subtotal + tax);
  });

  it("should return zero totals for empty cart", () => {
    const { subtotal, tax, total } = calculateTotals([]);
    expect(subtotal).toBe(0);
    expect(tax).toBe(0);
    expect(total).toBe(0);
  });

  it("should calculate totals for multiple products", () => {
    const items: CartItem[] = [
      { product: sampleProduct, quantity: 2 },
      { product: sampleProduct2, quantity: 3 },
    ];
    const { subtotal } = calculateTotals(items);
    expect(subtotal).toBe(18900 * 2 + 8500 * 3);
  });
});

// ─── CFDI RFC Validation Tests ────────────────────────────────────────────

function validateRFC(rfc: string): boolean {
  const rfcPattern = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/;
  return rfcPattern.test(rfc.toUpperCase().trim());
}

describe("RFC Validation (CFDI 4.0)", () => {
  it("should validate a valid moral entity RFC (4 letters)", () => {
    expect(validateRFC("FERR123456XYZ")).toBe(true);
  });

  it("should validate a valid physical person RFC (3 letters)", () => {
    expect(validateRFC("ABC123456XYZ")).toBe(true);
  });

  it("should validate the generic public RFC", () => {
    expect(validateRFC("XAXX010101000")).toBe(true);
  });

  it("should reject RFC that is too short", () => {
    expect(validateRFC("AB123456XYZ")).toBe(false);
  });

  it("should reject RFC with invalid format", () => {
    expect(validateRFC("12345678901")).toBe(false);
  });

  it("should reject empty RFC", () => {
    expect(validateRFC("")).toBe(false);
  });

  it("should handle lowercase RFC (auto-uppercase)", () => {
    expect(validateRFC("ferr123456xyz")).toBe(true);
  });

  it("should reject RFC with special characters", () => {
    expect(validateRFC("FERR123456X-Z")).toBe(false);
  });
});

// ─── Price Formatting Tests ───────────────────────────────────────────────

function formatPrice(centavos: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(centavos / 100);
}

describe("Price Formatting", () => {
  it("should format centavos to MXN currency string", () => {
    const result = formatPrice(18900);
    expect(result).toContain("189");
    // Node.js may render as '$189.00' or 'MXN 189.00' depending on locale support
    expect(result.includes("MXN") || result.includes("$")).toBe(true);
  });

  it("should format zero correctly", () => {
    const result = formatPrice(0);
    expect(result).toContain("0");
  });

  it("should format large amounts correctly", () => {
    const result = formatPrice(1000000); // $10,000.00
    expect(result).toContain("10");
    expect(result).toContain("000");
  });
});

// ─── Barcode Lookup Tests ────────────────────────────────────────────────────

const SAMPLE_PRODUCTS_TEST = [
  { id: 1, name: "Llave de paso 1/2\" Urrea", category: "Plomería", price: 18900, stock: 45, barcode: "FERR000001" },
  { id: 2, name: "Tubo PVC 1/2\" x 6m Amanco", category: "PVC", price: 8500, stock: 120, barcode: "FERR000002" },
  { id: 3, name: "Tubo cobre 1/2\" x 3m", category: "Cobre", price: 32000, stock: 0, barcode: "FERR000003" },
];

function findProductByBarcode(barcode: string) {
  const normalized = barcode.trim();
  return SAMPLE_PRODUCTS_TEST.find(
    (p) => p.barcode === normalized || p.barcode?.toLowerCase() === normalized.toLowerCase()
  );
}

describe("Barcode Product Lookup", () => {
  it("should find a product by exact barcode", () => {
    const found = findProductByBarcode("FERR000001");
    expect(found).toBeDefined();
    expect(found?.name).toBe("Llave de paso 1/2\" Urrea");
  });

  it("should find a product by lowercase barcode", () => {
    const found = findProductByBarcode("ferr000002");
    expect(found).toBeDefined();
    expect(found?.id).toBe(2);
  });

  it("should find a product with leading/trailing whitespace", () => {
    const found = findProductByBarcode("  FERR000001  ");
    expect(found).toBeDefined();
    expect(found?.id).toBe(1);
  });

  it("should return undefined for unknown barcode", () => {
    const found = findProductByBarcode("UNKNOWN999");
    expect(found).toBeUndefined();
  });

  it("should return undefined for empty barcode", () => {
    const found = findProductByBarcode("");
    expect(found).toBeUndefined();
  });

  it("should detect out-of-stock product", () => {
    const found = findProductByBarcode("FERR000003");
    expect(found).toBeDefined();
    expect(found?.stock).toBe(0);
  });
});

// ─── CFDI XML Generation Tests ────────────────────────────────────────────

function generateCFDIXML(params: {
  folio: string;
  serie: string;
  rfc: string;
  businessName: string;
  postalCode: string;
  cfdiUse: string;
  fiscalRegime: string;
  subtotal: number;
  tax: number;
  total: number;
  concept: string;
}): string {
  const subtotalFormatted = (params.subtotal / 100).toFixed(2);
  const taxFormatted = (params.tax / 100).toFixed(2);
  const totalFormatted = (params.total / 100).toFixed(2);

  return `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante Version="4.0" Serie="${params.serie}" Folio="${params.folio}" SubTotal="${subtotalFormatted}" Total="${totalFormatted}">
  <cfdi:Receptor Rfc="${params.rfc}" Nombre="${params.businessName}" UsoCFDI="${params.cfdiUse}"/>
</cfdi:Comprobante>`;
}

describe("CFDI XML Generation", () => {
  const testParams = {
    folio: "00000001",
    serie: "A",
    rfc: "FERR123456XYZ",
    businessName: "FERRETERIA TEST SA DE CV",
    postalCode: "78000",
    cfdiUse: "G03",
    fiscalRegime: "601",
    subtotal: 100000,
    tax: 16000,
    total: 116000,
    concept: "Compra de materiales",
  };

  it("should generate valid XML with correct version", () => {
    const xml = generateCFDIXML(testParams);
    expect(xml).toContain('Version="4.0"');
  });

  it("should include correct folio and serie", () => {
    const xml = generateCFDIXML(testParams);
    expect(xml).toContain('Serie="A"');
    expect(xml).toContain('Folio="00000001"');
  });

  it("should include correct RFC", () => {
    const xml = generateCFDIXML(testParams);
    expect(xml).toContain('Rfc="FERR123456XYZ"');
  });

  it("should format subtotal correctly (centavos to pesos)", () => {
    const xml = generateCFDIXML(testParams);
    expect(xml).toContain('SubTotal="1000.00"');
  });

  it("should format total correctly", () => {
    const xml = generateCFDIXML(testParams);
    expect(xml).toContain('Total="1160.00"');
  });

  it("should include CFDI use code", () => {
    const xml = generateCFDIXML(testParams);
    expect(xml).toContain('UsoCFDI="G03"');
  });
});
