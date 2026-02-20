# Ferretería POS Mobile — TODO

## Configuración y Diseño
- [x] Generar logo e icono de la app (ferretería/plomería)
- [x] Configurar paleta de colores azul profesional (Plomerías Selecta)
- [x] Actualizar app.config.ts con nombre y branding
- [x] Configurar tema NativeWind con colores de marca

## Navegación y Estructura
- [x] Configurar tabs: POS, Carrito, Facturación, Admin, Reportes
- [x] Agregar iconos de tabs en icon-symbol.tsx
- [x] Crear CartContext con persistencia AsyncStorage
- [x] Crear estructura de tipos TypeScript compartidos

## Pantalla POS (Principal)
- [x] Barra de búsqueda de productos
- [x] Filtros de categoría horizontales (scroll)
- [x] Grid de tarjetas de producto (2 columnas)
- [x] Componente ProductCard con imagen, nombre, precio, stock
- [x] Botón agregar al carrito con feedback háptico
- [x] Badge de carrito en tab bar
- [x] Datos de productos de muestra (ferretería/plomería, 20 productos)

## Pantalla Carrito / Checkout
- [x] Lista de items del carrito
- [x] Controles +/- de cantidad
- [x] Resumen financiero (subtotal, IVA 16%, total)
- [x] Selector de método de pago (Efectivo, Tarjeta, Transferencia)
- [x] Botón "Cobrar" con confirmación
- [x] Pantalla de venta completada con opción de nueva venta
- [x] Botón "Solicitar Factura CFDI"
- [ ] Generar ticket de venta PDF (pendiente)

## Pantalla Facturación CFDI 4.0
- [x] Formulario de datos del receptor (RFC, Razón Social, Correo, CP)
- [x] Validación de RFC mexicano
- [x] Selector de Uso de CFDI (catálogo SAT completo)
- [x] Selector de Régimen Fiscal (catálogo SAT completo)
- [x] Generación de XML CFDI 4.0 (estructura completa)
- [x] Historial de facturas con estados (pendiente, generada, enviada, cancelada)
- [x] Función de cancelación de factura
- [ ] Generación de PDF de factura (pendiente)
- [ ] Timbrado con PAC (requiere certificado digital)

## Panel de Administración
- [x] Lista de productos con búsqueda
- [x] Formulario agregar/editar producto
- [x] Gestión de categorías
- [x] Control de stock e inventario (ajuste rápido +/-)
- [ ] Importar/exportar catálogo (pendiente)

## Pantalla de Reportes
- [x] Resumen del día (ventas, transacciones, ticket promedio)
- [x] Historial de transacciones recientes
- [x] Productos más vendidos (top 5)
- [x] Ventas por categoría con gráfica de barras
- [x] Gráfica de ventas por hora
- [x] Selector de período (Hoy / Semana / Mes)

## Pruebas
- [x] Tests unitarios para CartContext (reducer, totales)
- [x] Tests para validación RFC
- [x] Tests para generación CFDI XML
- [x] Tests para formateo de precios
