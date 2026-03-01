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

## Lector de Código de Barras
- [x] Instalar expo-camera
- [x] Crear componente BarcodeScanner modal reutilizable
- [x] Integrar botón de escáner en pantalla POS (catálogo)
- [x] Integrar botón de escáner en pantalla Carrito
- [x] Buscar producto por código de barras escaneado
- [x] Agregar al carrito automáticamente al escanear
- [x] Feedback háptico y visual al escanear
- [x] Manejo de permisos de cámara
- [x] Fallback para web (sin cámara nativa)
- [x] Agregar barcodes a todos los productos de muestra (FERR000001-FERR000020)

## Sugerencias v1.2

### PDF de Ticket de Venta
- [x] Instalar expo-print y expo-sharing
- [x] Crear función generateTicketHTML con datos de la venta
- [x] Botón "Compartir ticket" en pantalla de venta completada
- [x] Incluir: folio, fecha, productos, subtotal, IVA, total, método de pago
- [x] Compartir via sistema nativo (WhatsApp, correo, etc.)

### Escáner en Panel de Administración
- [x] Botón 📷 en formulario de agregar/editar producto
- [x] Al escanear, pre-llenar campo de código de barras
- [x] Verificar si el código ya existe en el catálogo
- [x] Alerta si el producto ya está registrado

### Modo de Escaneo Continuo
- [x] Prop continuo en BarcodeScannerModal
- [x] Lista de productos escaneados dentro del modal
- [x] Contador de items escaneados en tiempo real
- [x] Botón "Agregar todos al carrito" al finalizar
- [x] Botón de modo continuo (📦) en header del carrito

## Sugerencias v1.3

### Historial de Ventas
- [x] Crear contexto SalesHistoryContext con AsyncStorage
- [x] Guardar cada venta completada con folio, fecha, items, total, método de pago
- [x] Pantalla de historial con lista de ventas ordenadas por fecha
- [x] Búsqueda por folio, fecha o monto
- [x] Detalle de venta con opción de reabrir ticket PDF
- [x] Estadísticas rápidas: ventas del día, semana, mes

### Descuentos y Promociones
- [x] Campo de descuento por porcentaje o monto fijo en carrito
- [x] Descuento por producto individual (soporte en CartContext)
- [x] Descuento global al total del carrito
- [x] Vista previa del descuento antes de aplicar
- [x] Código de promoción (cupón) opcional
- [x] Resumen de descuentos en pantalla de checkout y ticket

### Sincronización en la Nube
- [x] Leer server/README.md para entender el backend
- [x] Crear esquema de base de datos: products, sales, sale_items
- [x] Ejecutar migración de base de datos (drizzle)
- [x] Crear tRPC routes para sales.create, sales.recent, products.list, products.upsert
- [x] Hook useCloudSync para sincronizar ventas locales al servidor
- [x] Indicador de estado de sincronización en pantalla de reportes
- [x] Marcar ventas como sincronizadas tras éxito en la nube

## Sincronización con InvenSync Web (v1.4)

- [x] Crear lib/invensync.ts con cliente tRPC apuntando a https://inv-sync-y67uteyo.manus.space
- [x] Crear hook useInvenSync con push de productos y ventas
- [x] Crear InvenSyncContext global con auto-sync al completar venta
- [x] Sincronizar catálogo de productos (push) al presionar "Sincronizar ahora"
- [x] Sincronizar ventas completadas al servidor InvenSync (push automático)
- [x] Cola de reintentos offline con AsyncStorage (enqueueSync/flushSyncQueue)
- [x] Mostrar InvenSyncBadge (punto animado) en header del catálogo
- [x] Mostrar indicador de sincronización en pantalla de reportes
- [x] Manejar errores de red con cola de reintentos
- [x] Botón manual "Sincronizar ahora" en pantalla de reportes con alert de resultado
- [x] Botón "Ver dashboard" abre InvenSync en el navegador

## Pull de Productos desde InvenSync (v1.5)

- [x] Explorar endpoint sync.pull y products.list de InvenSync
- [x] Crear ProductsContext con catálogo dinámico y AsyncStorage
- [x] Función pullProducts en lib/invensync.ts (con timestamp de última sync)
- [x] Auto-pull al abrir la app (InvenSyncContext onMount + ProductsProvider)
- [x] Pull manual con pull-to-refresh (RefreshControl) en pantalla de catálogo
- [x] Banner "Actualizando catálogo..." durante el pull
- [x] Merge inteligente: conserva productos locales si InvenSync vacío
- [x] Timestamp "Última sync: HH:MM" visible en catálogo
- [x] Alert con conteo de productos actualizados tras pull exitoso

## Sugerencias v1.6

### Gestión de Clientes con RFC
- [x] Crear CustomersContext con AsyncStorage (nombre, RFC, correo, teléfono)
- [x] Pantalla de clientes con lista, búsqueda y CRUD
- [x] Selector de cliente en pantalla de carrito (pre-llenar datos CFDI)
- [x] Pre-llenar formulario CFDI al seleccionar cliente frecuente
- [x] Historial de compras por cliente en detalle de cliente
- [x] Validación de formato RFC mexicano (12-13 caracteres)

### Cierre de Caja Diario
- [x] Crear CashRegisterContext con AsyncStorage (turnos, apertura, cierre)
- [x] Pantalla de apertura de turno con fondo inicial
- [x] Pantalla de cierre de caja: efectivo esperado vs. real
- [x] Cálculo automático: ventas en efectivo + fondo - retiros
- [x] Reporte de corte en PDF (ventas por método de pago, diferencia)
- [x] Registro automático de ventas en turno activo al completar cobro
- [x] Integración con CashRegisterContext en cart.tsx

### Notificaciones de Stock Bajo
- [x] Leer documentación expo-notifications
- [x] Configurar permisos de notificaciones push (requestPermission)
- [x] Hook useStockAlerts con umbral configurable por producto (default: 5)
- [x] Verificar stock al completar cada venta (checkStockLevels en cart.tsx)
- [x] Notificación push local cuando stock <= umbral
- [x] Notificación agrupada cuando múltiples productos tienen stock bajo
- [x] Banner de alerta en panel de Administración con lista de productos afectados

## Exportar Inventario a CSV ✅ (v1.7)

- [x] Crear lib/csv.ts con generateInventoryCSV, exportInventoryCSV y parseInventoryCSV
- [x] Botón 📤 "Exportar CSV" en header del panel de Administración
- [x] Botón 📥 "Importar CSV" en header del panel de Administración
- [x] Columnas: Código, Nombre, Categoría, Tipo, Medida, Precio, Stock, Descripción, Barcode
- [x] BOM UTF-8 para compatibilidad con Excel y LibreOffice
- [x] Compartir via sistema nativo (WhatsApp, correo, etc.)
- [x] Descarga directa en web (blob + anchor)
- [x] Importar productos desde archivo CSV externo con DocumentPicker
- [x] Merge inteligente: agrega nuevos sin sobrescribir existentes
- [x] Instalar expo-document-picker
- [x] Guardar archivo CSV en sistema de archivos con expo-file-system
- [x] Compartir CSV via expo-sharing (WhatsApp, correo, Drive, etc.)
- [x] Feedback de éxito con nombre del archivo y cantidad de productos
- [x] Importar CSV: leer archivo seleccionado y actualizar catálogo

## v1.8 — Selector de Cliente y Panel de Navegación

### Selector de Cliente en Carrito
- [x] Botón "Asignar cliente" en pantalla de carrito
- [x] Modal de selección con búsqueda de clientes
- [x] Mostrar cliente asignado con nombre y RFC en el resumen del carrito
- [x] Pre-llenar datos CFDI automáticamente al asignar cliente
- [x] Opción de quitar cliente asignado
- [x] Incluir nombre/RFC del cliente en el ticket PDF

### Panel de Navegación (Drawer)
- [x] Instalar @react-navigation/drawer
- [x] Crear DrawerMenu component con los 8 módulos
- [x] Tabs principales: Catálogo, Carrito, Facturación, Reportes (los más usados)
- [x] Drawer lateral: Admin, Clientes, Caja, Historial (módulos secundarios)
- [x] Botón hamburguesa (☰) en header para abrir el drawer
- [x] Icono y descripción de cada módulo en el drawer
- [x] Indicador de turno activo en el drawer
- [x] Badge de stock bajo en el drawer

## v1.8.6 — Mejora de Sincronización en Todas las Pantallas

### Sincronización en Tiempo Real
- [ ] Auditar implementación actual de sincronización en todos los contextos
- [ ] Implementar actualizaciones en tiempo real para inventario y carrito
- [ ] Agregar debouncing y batching para llamadas API
- [ ] Implementar sincronización offline-first con resolución de conflictos
- [ ] Agregar listeners de cambios en ProductsContext, CartContext, CustomersContext
- [ ] Sincronizar cambios de stock cuando se modifica en Admin
- [ ] Sincronizar cambios de cliente cuando se crea/edita en Clientes
- [ ] Sincronizar historial de ventas en tiempo real en Reportes
- [ ] Indicador visual de estado de sincronización en header


## v1.8.8 — Notificaciones Push, Dashboard de Sincronización, y Modo Offline

### Notificaciones Push
- [ ] Integrar expo-notifications para alertas de stock bajo
- [ ] Configurar permisos de notificaciones en iOS/Android
- [ ] Enviar notificación cuando stock cae por debajo del umbral
- [ ] Permitir usuario silenciar/personalizar alertas por categoría

### Dashboard de Sincronización
- [ ] Crear pantalla de Sincronización en Reportes
- [ ] Mostrar historial de cambios (últimas 50)
- [ ] Mostrar conflictos resueltos con detalles
- [ ] Estadísticas: items sincronizados, errores, tiempo promedio
- [ ] Opción de forzar sincronización manual

### Modo Offline Mejorado
- [ ] Integrar expo-network para detectar conexión
- [ ] Mostrar indicador de conexión en header
- [ ] Encolar operaciones cuando no hay conexión
- [ ] Sincronizar automáticamente cuando vuelve la conexión
- [ ] Mostrar badge de cambios pendientes offline


## v1.9 — Integración de Notificaciones, Dashboard de Sync, e Indicador de Conexión

### Notificaciones Push en ProductsContext
- [ ] Integrar notificaciones en updateProduct cuando stock cae bajo umbral
- [ ] Enviar notificación local con título, descripción y sonido
- [ ] Permitir usuario tocar notificación para ir a Admin
- [ ] Agrupar múltiples notificaciones en una sola alerta

### Dashboard de Sincronización en Reportes
- [ ] Crear pantalla SyncDashboard.tsx en app/(tabs)/
- [ ] Mostrar estadísticas: total syncs, éxito, errores, conflictos
- [ ] Gráfica de sincronizaciones por hora (últimas 24h)
- [ ] Historial de últimas 20 sincronizaciones con detalles
- [ ] Botón "Forzar sincronización ahora" con spinner
- [ ] Mostrar conflictos resueltos con detalles (local vs remote)

### Indicador de Conexión en Header
- [ ] Mostrar punto verde/rojo en header indicando online/offline
- [ ] Badge con número de operaciones pendientes offline
- [ ] Tooltip mostrando "Conectado" o "Sin conexión - X operaciones pendientes"
- [ ] Animación de sincronización cuando se restaura conexión


## v2.0 — Sincronización Bidireccional en Tiempo Real con tRPC

### Procedimientos tRPC para Sincronización
- [ ] Crear router de productos con procedures: `getAll`, `update`, `subscribe`
- [ ] Crear router de inventario con procedures: `updateStock`, `subscribeToChanges`
- [ ] Crear router de ventas con procedures: `create`, `list`, `subscribe`
- [ ] Implementar autenticación en procedures con session
- [ ] Agregar validación de datos con Zod en todos los procedures

### WebSocket Subscriptions para Actualizaciones en Vivo
- [ ] Configurar WebSocket en servidor tRPC
- [ ] Implementar `product.subscribe` para cambios de productos
- [ ] Implementar `inventory.subscribe` para cambios de stock
- [ ] Implementar `sales.subscribe` para nuevas ventas
- [ ] Manejar reconexión automática en cliente

### Integración en Contextos
- [ ] Integrar tRPC sync en ProductsContext
- [ ] Integrar tRPC sync en CartContext
- [ ] Integrar tRPC sync en SalesContext
- [ ] Sincronizar cambios locales con servidor automáticamente
- [ ] Mostrar indicador de "sincronizado" vs "pendiente"

### Testing Multi-Dispositivo
- [ ] Abrir app en 2 dispositivos/navegadores
- [ ] Cambiar stock en dispositivo 1 y verificar actualización en dispositivo 2
- [ ] Crear venta en dispositivo 1 y verificar en dispositivo 2
- [ ] Verificar resolución de conflictos cuando ambos cambian simultáneamente
- [ ] Probar desconexión/reconexión con sincronización pendiente


## v2.1 — APK Build, E2E Tests, y Optimización de Performance

### APK Build
- [ ] Configurar build.gradle para Android
- [ ] Generar APK con Expo Build Cloud
- [ ] Verificar APK en dispositivo físico

### E2E Tests (Detox)
- [ ] Instalar Detox y configurar
- [ ] Test: Sincronización de carrito entre dispositivos
- [ ] Test: Actualización de stock en tiempo real
- [ ] Test: Resolución de conflictos offline/online

### Performance Optimization
- [ ] Integrar Flipper para profiling
- [ ] Optimizar re-renders en ProductsContext
- [ ] Memoizar componentes pesados
- [ ] Reducir tamaño de bundle


## v2.2 — Animaciones Completas

### Utilidades de Animación
- [ ] Crear lib/animations.ts con animaciones reutilizables
- [ ] Implementar spring animations para transiciones fluidas
- [ ] Crear presets de animaciones (fadeIn, slideIn, scaleIn, etc.)

### Transiciones de Pantallas
- [ ] Animación al cambiar entre tabs (fade/slide)
- [ ] Animación al abrir/cerrar drawer (spring)
- [ ] Animación al navegar entre pantallas

### Componentes Interactivos
- [ ] Botones con feedback de presión (scale + haptic)
- [ ] Cards con hover/press animations
- [ ] Listas con entrada escalonada (staggered)
- [ ] Selector de cliente con animación de modal

### Indicadores Visuales
- [ ] Spinner animado para loading
- [ ] Progress bar con animación fluida
- [ ] Skeleton loading para contenido
- [ ] Badge de notificaciones con pulse

### Micro-interacciones
- [ ] Confirmación de agregar al carrito (checkmark)
- [ ] Feedback de venta completada (confetti/celebration)
- [ ] Animación de sincronización (sync indicator)
- [ ] Feedback de error con shake animation


## v2.3 — Diseño Profesional y Responsive

### Header y Layout
- [ ] Ajustar alineación del título en header
- [ ] Implementar responsive design para diferentes tamaños de pantalla
- [ ] Fijar espaciado consistente en todo el app
- [ ] Mejorar contraste y legibilidad de texto

### Tab Bar
- [ ] Mostrar solo iconos en tab bar (sin etiquetas de texto)
- [ ] Reducir altura del tab bar
- [ ] Posicionar correctamente los 4 tabs principales
- [ ] Agregar animación de transición entre tabs

### Componentes
- [ ] Ajustar tamaño de cards para diferentes pantallas
- [ ] Mejorar padding y margins en listas
- [ ] Hacer botones más grandes y accesibles
- [ ] Optimizar tamaño de fuentes para legibilidad
