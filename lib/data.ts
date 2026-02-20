import { Product } from "@/contexts/CartContext";

export const CATEGORIES = [
  "Todos",
  "Plomería",
  "Cobre",
  "PVC",
  "Gas",
  "Eléctrico",
  "Herramientas",
  "Ferretería",
] as const;

export type Category = (typeof CATEGORIES)[number];

// Sample products for ferretería/plomería (prices in centavos)
export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 1,
    name: "Llave de paso 1/2\" Urrea",
    category: "Plomería",
    type: "Llave de paso",
    size: '1/2"',
    price: 18900,
    stock: 45,
    description: "Llave de paso cromada de alta calidad marca Urrea",
    barcode: "FERR000001",
  },
  {
    id: 2,
    name: "Tubo PVC 1/2\" x 6m Amanco",
    category: "PVC",
    type: "Tubo",
    size: '1/2" x 6m',
    price: 8500,
    stock: 120,
    description: "Tubo PVC hidráulico para agua fría",
    barcode: "FERR000002",
  },
  {
    id: 3,
    name: "Tubo cobre 1/2\" x 3m",
    category: "Cobre",
    type: "Tubo",
    size: '1/2" x 3m',
    price: 32000,
    stock: 30,
    description: "Tubo de cobre tipo M para instalaciones hidráulicas",
    barcode: "FERR000003",
  },
  {
    id: 4,
    name: "Codo PVC 90° 1/2\"",
    category: "PVC",
    type: "Codo",
    size: '1/2"',
    price: 350,
    stock: 500,
    description: "Codo PVC hidráulico 90 grados",
    barcode: "FERR000004",
  },
  {
    id: 5,
    name: "Manguera gas 1.5m Helvex",
    category: "Gas",
    type: "Manguera",
    size: "1.5m",
    price: 12500,
    stock: 25,
    description: "Manguera flexible para gas LP certificada",
    barcode: "FERR000005",
  },
  {
    id: 6,
    name: "Regulador gas LP Mabe",
    category: "Gas",
    type: "Regulador",
    size: "Estándar",
    price: 28900,
    stock: 15,
    description: "Regulador de presión para gas LP doméstico",
    barcode: "FERR000006",
  },
  {
    id: 7,
    name: "Cable THW 12 AWG (metro)",
    category: "Eléctrico",
    type: "Cable",
    size: "12 AWG",
    price: 1800,
    stock: 200,
    description: "Cable eléctrico THW calibre 12 por metro",
    barcode: "FERR000007",
  },
  {
    id: 8,
    name: "Contacto doble polarizado",
    category: "Eléctrico",
    type: "Contacto",
    size: "Estándar",
    price: 4500,
    stock: 80,
    description: "Contacto eléctrico doble polarizado para empotrar",
    barcode: "FERR000008",
  },
  {
    id: 9,
    name: "Llave ajustable 10\" Stanley",
    category: "Herramientas",
    type: "Llave",
    size: '10"',
    price: 22000,
    stock: 20,
    description: "Llave ajustable de acero cromado Stanley",
    barcode: "FERR000009",
  },
  {
    id: 10,
    name: "Desarmador de cruz #2",
    category: "Herramientas",
    type: "Desarmador",
    size: "#2",
    price: 5500,
    stock: 60,
    description: "Desarmador de cruz punta magnética",
    barcode: "FERR000010",
  },
  {
    id: 11,
    name: "Cemento PVC Tangit 250ml",
    category: "PVC",
    type: "Cemento",
    size: "250ml",
    price: 8900,
    stock: 40,
    description: "Cemento solvente para uniones PVC",
    barcode: "FERR000011",
  },
  {
    id: 12,
    name: "Tee PVC 1/2\"",
    category: "PVC",
    type: "Tee",
    size: '1/2"',
    price: 450,
    stock: 400,
    description: "Tee PVC hidráulica para derivaciones",
    barcode: "FERR000012",
  },
  {
    id: 13,
    name: "Válvula de flotador 1/2\"",
    category: "Plomería",
    type: "Válvula",
    size: '1/2"',
    price: 9800,
    stock: 35,
    description: "Válvula de flotador para tinaco o cisterna",
    barcode: "FERR000013",
  },
  {
    id: 14,
    name: "Cinta teflón 3/4\" x 12m",
    category: "Plomería",
    type: "Cinta",
    size: '3/4" x 12m',
    price: 1200,
    stock: 300,
    description: "Cinta de politetrafluoroetileno para sellado de roscas",
    barcode: "FERR000014",
  },
  {
    id: 15,
    name: "Martillo carpintero 16oz",
    category: "Herramientas",
    type: "Martillo",
    size: "16oz",
    price: 18500,
    stock: 25,
    description: "Martillo de carpintero con mango de fibra de vidrio",
    barcode: "FERR000015",
  },
  {
    id: 16,
    name: "Broca mampostería 1/4\"",
    category: "Ferretería",
    type: "Broca",
    size: '1/4"',
    price: 2800,
    stock: 150,
    description: "Broca para mampostería y concreto",
    barcode: "FERR000016",
  },
  {
    id: 17,
    name: "Tornillo drywall 1\" (caja 100)",
    category: "Ferretería",
    type: "Tornillo",
    size: '1"',
    price: 3500,
    stock: 200,
    description: "Tornillo autorroscante para drywall caja 100 piezas",
    barcode: "FERR000017",
  },
  {
    id: 18,
    name: "Monomando lavabo Helvex",
    category: "Plomería",
    type: "Monomando",
    size: "Estándar",
    price: 58900,
    stock: 12,
    description: "Monomando para lavabo cromado Helvex serie básica",
    barcode: "FERR000018",
  },
  {
    id: 19,
    name: "Interruptor sencillo Leviton",
    category: "Eléctrico",
    type: "Interruptor",
    size: "Estándar",
    price: 3800,
    stock: 90,
    description: "Interruptor sencillo para empotrar 15A 127V",
    barcode: "FERR000019",
  },
  {
    id: 20,
    name: "Tubo conduit 3/4\" x 3m",
    category: "Eléctrico",
    type: "Conduit",
    size: '3/4" x 3m',
    price: 6500,
    stock: 75,
    description: "Tubo conduit PVC para instalaciones eléctricas",
    barcode: "FERR000020",
  },
];

// Format price from centavos to MXN string
export function formatPrice(centavos: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(centavos / 100);
}

// Get products by category
export function getProductsByCategory(category: Category): Product[] {
  if (category === "Todos") return SAMPLE_PRODUCTS;
  return SAMPLE_PRODUCTS.filter((p) => p.category === category);
}

// Search products (also matches barcode)
export function searchProducts(query: string, category: Category = "Todos"): Product[] {
  const base = getProductsByCategory(category);
  if (!query.trim()) return base;
  const q = query.toLowerCase();
  return base.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.type && p.type.toLowerCase().includes(q)) ||
      (p.size && p.size.toLowerCase().includes(q)) ||
      (p.barcode && p.barcode.toLowerCase().includes(q))
  );
}

// Find product by exact barcode
export function findProductByBarcode(barcode: string): Product | undefined {
  const normalized = barcode.trim();
  return SAMPLE_PRODUCTS.find(
    (p) => p.barcode === normalized || p.barcode?.toLowerCase() === normalized.toLowerCase()
  );
}
