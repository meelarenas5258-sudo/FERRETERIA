# Ferretería POS Mobile — Diseño de Interfaz

## Concepto Visual

La aplicación adopta un estilo **profesional industrial** inspirado en Plomerías Selecta, combinando la robustez visual de una ferretería con la limpieza y usabilidad de una app iOS moderna. El diseño prioriza la velocidad de operación del cajero, la legibilidad de precios y la confianza del cliente.

---

## Paleta de Colores

| Token | Valor Claro | Valor Oscuro | Uso |
|-------|-------------|--------------|-----|
| `primary` | `#0057B8` | `#1A7FE8` | Botones principales, encabezados, acentos |
| `background` | `#F5F7FA` | `#0F1117` | Fondo de pantallas |
| `surface` | `#FFFFFF` | `#1C2030` | Tarjetas, modales, paneles |
| `foreground` | `#0D1B2A` | `#E8EDF2` | Texto principal |
| `muted` | `#6B7A8D` | `#8A9BB0` | Texto secundario, etiquetas |
| `border` | `#D1D9E0` | `#2A3548` | Bordes, divisores |
| `success` | `#00A651` | `#2ECC71` | Confirmaciones, stock disponible |
| `warning` | `#F59E0B` | `#FBBF24` | Stock bajo, alertas |
| `error` | `#DC2626` | `#EF4444` | Errores, cancelaciones |
| `accent` | `#FF6B00` | `#FF8C38` | Precios con descuento, destacados |

---

## Tipografía

- **Encabezados**: System font bold (SF Pro Display en iOS, Roboto Bold en Android)
- **Cuerpo**: System font regular
- **Precios/Números**: Monoespaciada para alineación perfecta en listas de productos

---

## Lista de Pantallas

### 1. Pantalla POS (Principal) — `app/(tabs)/index.tsx`
**Contenido principal:**
- Barra de búsqueda de productos en la parte superior
- Filtros de categoría horizontales (Plomería, Cobre, PVC, Gas, Eléctrico, Herramientas, Ferretería)
- Grid de tarjetas de producto (2 columnas) con imagen, nombre, precio y botón agregar
- Panel lateral/inferior del carrito con resumen de items, subtotal, IVA y total
- Botón "Cobrar" prominente en azul

### 2. Carrito / Checkout — `app/(tabs)/cart.tsx`
**Contenido principal:**
- Lista de productos seleccionados con imagen, nombre, cantidad y precio
- Controles +/- para ajustar cantidades
- Resumen financiero: subtotal, IVA 16%, total
- Opciones de pago: Efectivo, Tarjeta, Transferencia
- Botón "Generar Ticket" y "Solicitar Factura CFDI"

### 3. Facturación CFDI — `app/(tabs)/invoice.tsx`
**Contenido principal:**
- Formulario de datos del receptor: RFC, Razón Social, Correo, CP
- Selector de Uso de CFDI (catálogo SAT)
- Selector de Régimen Fiscal
- Resumen de la venta a facturar
- Botón "Generar Factura CFDI"
- Historial de facturas emitidas con estado (Pendiente / Generada / Enviada / Cancelada)

### 4. Administración — `app/(tabs)/admin.tsx`
**Contenido principal:**
- Lista de productos con búsqueda y filtros
- Botón "Agregar Producto" con formulario completo
- Edición inline de precio y stock
- Gestión de categorías
- Importación/exportación de catálogo

### 5. Reportes / Dashboard — `app/(tabs)/reports.tsx`
**Contenido principal:**
- Resumen del día: ventas totales, número de transacciones, ticket promedio
- Gráfico de ventas por hora (barras)
- Productos más vendidos (top 5)
- Ventas por categoría (dona/pie)
- Historial de transacciones del día

---

## Flujos de Usuario Principales

### Flujo 1: Venta Rápida
1. Cajero abre app → Pantalla POS con catálogo
2. Busca o selecciona producto por categoría
3. Toca tarjeta de producto → Se agrega al carrito (feedback háptico)
4. Ajusta cantidades en el carrito
5. Toca "Cobrar" → Modal de pago
6. Selecciona método de pago → Confirma
7. Se genera ticket → Opción de imprimir/compartir

### Flujo 2: Venta con Factura CFDI
1. Completa venta (Flujo 1)
2. En checkout, toca "Solicitar Factura CFDI"
3. Ingresa RFC del cliente → Sistema autocompleta si es cliente frecuente
4. Selecciona Uso de CFDI y Régimen Fiscal
5. Confirma → Se genera XML CFDI 4.0 y PDF
6. Sistema envía por correo automáticamente

### Flujo 3: Gestión de Inventario
1. Admin abre tab "Administración"
2. Busca producto → Edita precio/stock
3. Agrega nuevo producto con imagen, categoría, precio
4. Guarda cambios → Disponible inmediatamente en POS

---

## Componentes Reutilizables

| Componente | Descripción |
|------------|-------------|
| `ProductCard` | Tarjeta de producto con imagen, nombre, precio, stock y botón agregar |
| `CartItem` | Item del carrito con controles de cantidad |
| `CategoryFilter` | Scroll horizontal de chips de categoría |
| `PriceTag` | Componente de precio con formato MXN y descuento opcional |
| `CFDIForm` | Formulario de datos fiscales con validación RFC |
| `SalesSummary` | Resumen financiero con subtotal, IVA y total |
| `StatusBadge` | Badge de estado para facturas (colores por estado) |

---

## Consideraciones de UX Móvil

La app está diseñada para uso intensivo en mostrador, con elementos táctiles de mínimo 44pt para facilitar el uso con una sola mano. Los precios se muestran en tamaño grande para evitar errores de lectura. El carrito siempre es visible o accesible con un toque desde cualquier pantalla.
