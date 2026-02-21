import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import type { Product } from "@/contexts/CartContext";

/**
 * Escapa un valor para CSV: envuelve en comillas si contiene coma, comillas o salto de línea.
 */
function escapeCSV(value: string | number | undefined | null): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Genera el contenido CSV del inventario de productos.
 * Columnas: Código, Nombre, Categoría, Tipo, Medida, Precio, Stock, Unidad, Código de Barras
 */
export function generateInventoryCSV(products: Product[]): string {
  const headers = [
    "Código",
    "Nombre",
    "Categoría",
    "Tipo",
    "Medida",
    "Precio",
    "Stock",
    "Descripción",
    "Código de Barras",
  ];

  const rows = products.map((p) => [
    escapeCSV(p.id),
    escapeCSV(p.name),
    escapeCSV(p.category),
    escapeCSV(p.type),
    escapeCSV(p.size),
    escapeCSV(p.price),
    escapeCSV(p.stock),
    escapeCSV(p.description),
    escapeCSV(p.barcode),
  ]);

  const lines = [headers.join(","), ...rows.map((r) => r.join(","))];
  return lines.join("\n");
}

/**
 * Exporta el inventario como archivo CSV y abre el diálogo de compartir del sistema.
 * En web, descarga el archivo directamente.
 */
export async function exportInventoryCSV(products: Product[]): Promise<{ success: boolean; filename: string; count: number }> {
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const filename = `inventario_ferreteria_${dateStr}.csv`;
  const csvContent = generateInventoryCSV(products);

  if (Platform.OS === "web") {
    // Web: crear blob y descargar
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return { success: true, filename, count: products.length };
  }

  // Native: escribir archivo y compartir
  const fileUri = `${FileSystem.cacheDirectory}${filename}`;
  // Add BOM for Excel compatibility with UTF-8
  await FileSystem.writeAsStringAsync(fileUri, "\uFEFF" + csvContent, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error("El sistema de compartir no está disponible en este dispositivo.");
  }

  await Sharing.shareAsync(fileUri, {
    mimeType: "text/csv",
    dialogTitle: `Exportar inventario — ${products.length} productos`,
    UTI: "public.comma-separated-values-text",
  });

  return { success: true, filename, count: products.length };
}

/**
 * Parsea un CSV de inventario y devuelve un array de productos parciales.
 * Útil para importar productos desde un archivo externo.
 */
export function parseInventoryCSV(csvText: string): Partial<Product>[] {
  const lines = csvText.trim().split("\n");
  if (lines.length < 2) return [];

  // Skip header row
  const dataLines = lines.slice(1);

  return dataLines
    .map((line) => {
      // Simple CSV parse (handles quoted fields)
      const fields: string[] = [];
      let current = "";
      let inQuotes = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === "," && !inQuotes) {
          fields.push(current.trim());
          current = "";
        } else {
          current += char;
        }
      }
      fields.push(current.trim());

      const [id, name, category, type, size, price, stock, unit, barcode] = fields;

      if (!name || !price) return null;

      return {
        id: id ? parseInt(id, 10) || Date.now() : Date.now(),
        name: name || "",
        category: category || "General",
        type: type || undefined,
        size: size || undefined,
        price: parseFloat(price) || 0,
        stock: parseInt(stock, 10) || 0,
        description: unit || undefined,
        barcode: barcode || undefined,
      } as Partial<Product>;
    })
    .filter(Boolean) as Partial<Product>[];
}
