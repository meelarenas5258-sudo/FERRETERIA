import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform, Alert } from "react-native";
import type { CartItem } from "@/contexts/CartContext";
import { formatPrice } from "./data";

export interface TicketData {
  folio: string;
  date: Date | string;
  items: CartItem[];
  subtotal: number;
  discount?: number;
  tax: number;
  total: number;
  paymentMethod: string;
  cashReceived?: number;
  change?: number;
  businessName?: string;
  businessRFC?: string;
  businessAddress?: string;
  customerName?: string;
  customerRFC?: string;
}

function padStart(str: string, length: number, char = "0"): string {
  while (str.length < length) str = char + str;
  return str;
}

function formatDate(date: Date): string {
  const d = padStart(date.getDate().toString(), 2);
  const m = padStart((date.getMonth() + 1).toString(), 2);
  const y = date.getFullYear();
  const h = padStart(date.getHours().toString(), 2);
  const min = padStart(date.getMinutes().toString(), 2);
  return `${d}/${m}/${y} ${h}:${min}`;
}

function getCategoryEmoji(category: string): string {
  const map: Record<string, string> = {
    "Plomería": "🔧",
    "Cobre": "🔩",
    "PVC": "🪠",
    "Gas": "🔥",
    "Eléctrico": "⚡",
    "Herramientas": "🛠️",
    "Ferretería": "🔨",
  };
  return map[category] ?? "📦";
}

export function generateTicketHTML(data: TicketData): string {
  const {
    folio,
    items,
    subtotal,
    tax,
    total,
    paymentMethod,
    businessName = "Ferreteriía POS",
    businessRFC = "XAXX010101000",
    businessAddress = "México",
    customerName,
    customerRFC,
  } = data;
  const date: Date = typeof data.date === "string" ? new Date(data.date) : data.date;

  const itemsHTML = items
    .map(
      (item) => `
      <tr>
        <td class="item-name">
          <span class="item-emoji">${getCategoryEmoji(item.product.category)}</span>
          <div>
            <div class="item-title">${item.product.name}</div>
            <div class="item-cat">${item.product.category}${item.product.size ? " · " + item.product.size : ""}</div>
          </div>
        </td>
        <td class="item-qty">${item.quantity}</td>
        <td class="item-price">${formatPrice(item.product.price)}</td>
        <td class="item-total">${formatPrice(item.product.price * item.quantity)}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Ticket de Venta ${folio}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      background: #f5f7fa;
      padding: 24px 16px;
      color: #0d1b2a;
    }
    .ticket {
      max-width: 420px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0,0,0,0.10);
    }
    /* Header */
    .header {
      background: linear-gradient(135deg, #0057B8 0%, #003d82 100%);
      color: white;
      padding: 24px 20px 20px;
      text-align: center;
    }
    .header-logo {
      font-size: 36px;
      margin-bottom: 8px;
    }
    .header-title {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }
    .header-subtitle {
      font-size: 12px;
      opacity: 0.8;
      margin-top: 2px;
    }
    .header-rfc {
      font-size: 11px;
      opacity: 0.7;
      margin-top: 4px;
      font-family: monospace;
    }
    /* Folio banner */
    .folio-banner {
      background: #FF6B00;
      color: white;
      text-align: center;
      padding: 10px;
    }
    .folio-label {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 1px;
      opacity: 0.9;
    }
    .folio-number {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 2px;
    }
    /* Info row */
    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 20px;
      background: #f5f7fa;
      border-bottom: 1px solid #e5e7eb;
      font-size: 12px;
    }
    .info-label { color: #6b7a8d; font-weight: 500; }
    .info-value { color: #0d1b2a; font-weight: 700; }
    /* Items table */
    .items-section {
      padding: 0 20px;
    }
    .items-header {
      display: flex;
      justify-content: space-between;
      padding: 12px 0 8px;
      border-bottom: 2px solid #0057B8;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #0057B8;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    table thead tr th {
      padding: 10px 0 8px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #0057B8;
      border-bottom: 2px solid #0057B8;
      text-align: left;
    }
    table thead tr th:not(:first-child) { text-align: right; }
    table tbody tr {
      border-bottom: 1px solid #f0f0f0;
    }
    table tbody tr:last-child { border-bottom: none; }
    td { padding: 10px 0; vertical-align: top; }
    .item-name {
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }
    .item-emoji { font-size: 20px; line-height: 1.2; }
    .item-title { font-size: 12px; font-weight: 600; line-height: 1.4; }
    .item-cat { font-size: 10px; color: #6b7a8d; margin-top: 2px; }
    .item-qty { text-align: right; font-size: 13px; font-weight: 700; color: #0057B8; white-space: nowrap; padding-left: 8px; }
    .item-price { text-align: right; font-size: 11px; color: #6b7a8d; white-space: nowrap; padding-left: 8px; }
    .item-total { text-align: right; font-size: 13px; font-weight: 700; white-space: nowrap; padding-left: 8px; }
    /* Totals */
    .totals {
      margin: 0 20px;
      border-top: 2px solid #e5e7eb;
      padding-top: 12px;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      font-size: 13px;
    }
    .total-row .label { color: #6b7a8d; }
    .total-row .value { font-weight: 600; }
    .total-row.grand {
      margin-top: 8px;
      padding-top: 10px;
      border-top: 2px solid #0057B8;
    }
    .total-row.grand .label {
      font-size: 16px;
      font-weight: 800;
      color: #0d1b2a;
    }
    .total-row.grand .value {
      font-size: 22px;
      font-weight: 900;
      color: #0057B8;
    }
    /* Payment */
    .payment-section {
      margin: 16px 20px 0;
      background: #f0f7ff;
      border-radius: 10px;
      padding: 12px 16px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .payment-icon { font-size: 22px; }
    .payment-label { font-size: 11px; color: #6b7a8d; font-weight: 500; }
    .payment-method { font-size: 14px; font-weight: 700; color: #0057B8; }
    /* Footer */
    .footer {
      text-align: center;
      padding: 20px;
      margin-top: 16px;
    }
    .footer-thanks {
      font-size: 15px;
      font-weight: 700;
      color: #0057B8;
      margin-bottom: 4px;
    }
    .footer-sub {
      font-size: 11px;
      color: #6b7a8d;
    }
    .footer-divider {
      border: none;
      border-top: 2px dashed #e5e7eb;
      margin: 12px 0;
    }
    .barcode-placeholder {
      font-family: monospace;
      font-size: 10px;
      color: #6b7a8d;
      letter-spacing: 3px;
    }
  </style>
</head>
<body>
  <div class="ticket">
    <!-- Header -->
    <div class="header">
      <div class="header-logo">🔧</div>
      <div class="header-title">${businessName}</div>
      <div class="header-subtitle">Punto de Venta · Comprobante de Compra</div>
      <div class="header-rfc">RFC: ${businessRFC} · ${businessAddress}</div>
    </div>

    <!-- Folio -->
    <div class="folio-banner">
      <div class="folio-label">Folio de venta</div>
      <div class="folio-number">${folio}</div>
    </div>

    <!-- Info -->
    <div class="info-row">
      <span class="info-label">Fecha y hora</span>
      <span class="info-value">${formatDate(date)}</span>
    </div>
    <div class="info-row">
      <span class="info-label">Productos</span>
      <span class="info-value">${items.reduce((s, i) => s + i.quantity, 0)} artículo${items.reduce((s, i) => s + i.quantity, 0) !== 1 ? "s" : ""}</span>
    </div>
    ${customerName ? `
    <div class="info-row">
      <span class="info-label">Cliente</span>
      <span class="info-value">${customerName}</span>
    </div>
    <div class="info-row">
      <span class="info-label">RFC</span>
      <span class="info-value" style="font-family: monospace; font-size: 11px;">${customerRFC}</span>
    </div>
    ` : ""}


    <!-- Items -->
    <div class="items-section">
      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Cant.</th>
            <th>P.Unit</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHTML}
        </tbody>
      </table>
    </div>

    <!-- Totals -->
    <div class="totals">
      <div class="total-row">
        <span class="label">Subtotal</span>
        <span class="value">${formatPrice(subtotal)}</span>
      </div>
      <div class="total-row">
        <span class="label">IVA (16%)</span>
        <span class="value">${formatPrice(tax)}</span>
      </div>
      <div class="total-row grand">
        <span class="label">TOTAL</span>
        <span class="value">${formatPrice(total)}</span>
      </div>
    </div>

    <!-- Payment -->
    <div class="payment-section">
      <div class="payment-icon">${
        paymentMethod === "Efectivo" ? "💵" :
        paymentMethod === "Tarjeta" ? "💳" : "📱"
      }</div>
      <div>
        <div class="payment-label">Método de pago</div>
        <div class="payment-method">${paymentMethod}</div>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <hr class="footer-divider" />
      <div class="footer-thanks">¡Gracias por su compra!</div>
      <div class="footer-sub">Conserve este comprobante para cualquier aclaración</div>
      <hr class="footer-divider" />
      <div class="barcode-placeholder">|||||||||||||||||||||||||||||||||||</div>
      <div style="font-size:10px;color:#6b7a8d;margin-top:4px;">${folio}</div>
    </div>
  </div>
</body>
</html>`;
}

let folioCounter = 1;

export function generateFolio(): string {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = padStart((now.getMonth() + 1).toString(), 2);
  const day = padStart(now.getDate().toString(), 2);
  const seq = padStart((folioCounter++).toString(), 4);
  return `${year}${month}${day}-${seq}`;
}

/** Alias for use in history screen */
export async function generateTicketPDF(data: TicketData): Promise<void> {
  return printAndShareTicket(data);
}

export async function printAndShareTicket(data: TicketData): Promise<void> {
  try {
    // Normalize date to Date object
  const normalizedData = { ...data, date: typeof data.date === "string" ? new Date(data.date) : data.date };
  const html = generateTicketHTML(normalizedData as TicketData & { date: Date });

    if (Platform.OS === "web") {
      // On web: open print dialog
      const printWindow = (window as any).open("", "_blank");
      if (printWindow) {
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.print();
      }
      return;
    }

    // Generate PDF
    const { uri } = await Print.printToFileAsync({ html, base64: false });

    // Check if sharing is available
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: `Ticket ${data.folio}`,
        UTI: "com.adobe.pdf",
      });
    } else {
      // Fallback: print directly
      await Print.printAsync({ uri });
    }
  } catch (error) {
    Alert.alert(
      "Error al generar ticket",
      "No se pudo generar el PDF del ticket. Intenta de nuevo.",
      [{ text: "OK" }]
    );
  }
}
