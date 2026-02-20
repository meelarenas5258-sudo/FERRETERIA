import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Dimensions,
  Pressable,
} from "react-native";
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from "expo-camera";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/use-colors";

interface BarcodeScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScanned: (barcode: string) => void;
  /** When true, scanner stays open after each scan and accumulates items */
  continuous?: boolean;
  /** Called with all scanned barcodes when user taps "Agregar todos" in continuous mode */
  onBatchScanned?: (barcodes: string[]) => void;
  title?: string;
  subtitle?: string;
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const VIEWFINDER_SIZE = Math.min(SCREEN_WIDTH * 0.65, 260);

export function BarcodeScannerModal({
  visible,
  onClose,
  onScanned,
  continuous = false,
  onBatchScanned,
  title = "Escanear código",
  subtitle = "Apunta la cámara al código de barras del producto",
}: BarcodeScannerModalProps) {
  const colors = useColors();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  // Continuous mode: list of scanned barcodes
  const [batchList, setBatchList] = useState<string[]>([]);

  // Reset state when modal opens
  useEffect(() => {
    if (visible) {
      setScanned(false);
      setLastScanned(null);
      setBatchList([]);
    }
  }, [visible]);

  const handleBarcodeScanned = useCallback(
    ({ data }: BarcodeScanningResult) => {
      if (scanned) return;
      setScanned(true);
      setLastScanned(data);

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      if (continuous) {
        // In continuous mode: add to batch list and re-enable scanner after short delay
        setBatchList((prev) => [...prev, data]);
        setTimeout(() => {
          setScanned(false);
          setLastScanned(null);
        }, 800);
      } else {
        // Single mode: close after scan
        setTimeout(() => {
          onScanned(data);
          setScanned(false);
        }, 600);
      }
    },
    [scanned, onScanned, continuous]
  );

  const handleRescan = useCallback(() => {
    setScanned(false);
    setLastScanned(null);
  }, []);

  const handleBatchDone = useCallback(() => {
    if (onBatchScanned && batchList.length > 0) {
      onBatchScanned(batchList);
    }
    onClose();
  }, [batchList, onBatchScanned, onClose]);

  // Web fallback — camera scanning not available
  if (Platform.OS === "web") {
    return (
      <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <View style={styles.overlay}>
          <View style={[styles.webFallback, { backgroundColor: colors.surface }]}>
            <Text style={styles.webFallbackEmoji}>📷</Text>
            <Text style={[styles.webFallbackTitle, { color: colors.foreground }]}>
              Cámara no disponible en web
            </Text>
            <Text style={[styles.webFallbackSubtitle, { color: colors.muted }]}>
              El escaneo de código de barras requiere la app nativa (iOS/Android). Usa la búsqueda de texto para encontrar productos.
            </Text>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: colors.primary }]}
              onPress={onClose}
            >
              <Text style={styles.closeButtonText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.container}>
        {/* Permission not granted */}
        {!permission?.granted ? (
          <View style={[styles.permissionContainer, { backgroundColor: colors.background }]}>
            <Text style={styles.permissionEmoji}>📷</Text>
            <Text style={[styles.permissionTitle, { color: colors.foreground }]}>
              Permiso de cámara requerido
            </Text>
            <Text style={[styles.permissionSubtitle, { color: colors.muted }]}>
              Para escanear códigos de barras necesitamos acceso a tu cámara
            </Text>
            <TouchableOpacity
              style={[styles.permissionButton, { backgroundColor: colors.primary }]}
              onPress={requestPermission}
            >
              <Text style={styles.permissionButtonText}>Permitir acceso</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelLink} onPress={onClose}>
              <Text style={[styles.cancelLinkText, { color: colors.muted }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* Camera view */
          <View style={styles.cameraContainer}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{
                barcodeTypes: [
                  "qr",
                  "ean13",
                  "ean8",
                  "code128",
                  "code39",
                  "code93",
                  "upc_a",
                  "upc_e",
                  "itf14",
                  "pdf417",
                  "aztec",
                  "datamatrix",
                ],
              }}
              onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
            />

            {/* Dark overlay with viewfinder cutout */}
            <View style={styles.overlay} pointerEvents="none">
              {/* Top dark area */}
              <View style={styles.overlayTop} />

              {/* Middle row: dark | viewfinder | dark */}
              <View style={styles.overlayMiddle}>
                <View style={styles.overlaySide} />
                {/* Viewfinder */}
                <View style={[styles.viewfinder, scanned && styles.viewfinderScanned]}>
                  {/* Corner brackets */}
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />

                  {/* Scan line animation */}
                  {!scanned && <View style={styles.scanLine} />}

                  {/* Success checkmark */}
                  {scanned && (
                    <View style={styles.successOverlay}>
                      <Text style={styles.successCheck}>✓</Text>
                    </View>
                  )}
                </View>
                <View style={styles.overlaySide} />
              </View>

              {/* Bottom dark area */}
              <View style={styles.overlayBottom} />
            </View>

            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity style={styles.headerCloseBtn} onPress={onClose}>
                <Text style={styles.headerCloseIcon}>✕</Text>
              </TouchableOpacity>
              <View style={styles.headerTextContainer}>
                <Text style={styles.headerTitle}>{title}</Text>
                <Text style={styles.headerSubtitle}>{subtitle}</Text>
              </View>
            </View>

            {/* Bottom info panel */}
            <View style={styles.bottomPanel}>
              {/* Continuous mode: batch counter */}
              {continuous && batchList.length > 0 && (
                <View style={styles.batchCounter}>
                  <Text style={styles.batchCounterText}>
                    ✅ {batchList.length} código{batchList.length !== 1 ? "s" : ""} escaneado{batchList.length !== 1 ? "s" : ""}
                  </Text>
                  <Text style={styles.batchCounterSub} numberOfLines={1}>
                    {batchList.slice(-2).join(" · ")}{batchList.length > 2 ? " · ..." : ""}
                  </Text>
                </View>
              )}

              {scanned && lastScanned ? (
                <View style={styles.scannedResult}>
                  <Text style={styles.scannedLabel}>Código detectado:</Text>
                  <Text style={styles.scannedCode} numberOfLines={1}>
                    {lastScanned}
                  </Text>
                  <Text style={styles.scannedStatus}>
                    {continuous ? "⏳ Procesando..." : "Buscando producto..."}
                  </Text>
                </View>
              ) : (
                <View style={styles.scanHint}>
                  <Text style={styles.scanHintText}>
                    {continuous
                      ? "📦 Escanea todos los productos y luego toca \"Agregar todos\""
                      : "📦 Apunta al código de barras del producto"}
                  </Text>
                  <Text style={styles.scanHintSub}>
                    Compatible con EAN-13, Code128, QR y más
                  </Text>
                </View>
              )}

              {/* Continuous mode: Add all button */}
              {continuous ? (
                <TouchableOpacity
                  style={[
                    styles.batchDoneButton,
                    batchList.length === 0 && styles.batchDoneButtonDisabled,
                  ]}
                  onPress={handleBatchDone}
                  disabled={batchList.length === 0}
                >
                  <Text style={styles.batchDoneButtonText}>
                    {batchList.length === 0
                      ? "Escanea al menos un producto"
                      : `➕ Agregar ${batchList.length} al carrito`}
                  </Text>
                </TouchableOpacity>
              ) : (
                scanned && (
                  <TouchableOpacity
                    style={styles.rescanButton}
                    onPress={handleRescan}
                  >
                    <Text style={styles.rescanButtonText}>Escanear otro</Text>
                  </TouchableOpacity>
                )
              )}
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  cameraContainer: {
    flex: 1,
  },
  // Overlay
  overlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "column",
  },
  overlayTop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  overlayMiddle: {
    flexDirection: "row",
    height: VIEWFINDER_SIZE,
  },
  overlaySide: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  overlayBottom: {
    flex: 1.5,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  // Viewfinder
  viewfinder: {
    width: VIEWFINDER_SIZE,
    height: VIEWFINDER_SIZE,
    position: "relative",
    overflow: "hidden",
  },
  viewfinderScanned: {
    backgroundColor: "rgba(0, 166, 81, 0.15)",
  },
  // Corner brackets
  corner: {
    position: "absolute",
    width: 24,
    height: 24,
    borderColor: "#FFFFFF",
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 4,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 4,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 4,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 4,
  },
  // Scan line
  scanLine: {
    position: "absolute",
    left: 8,
    right: 8,
    top: "50%",
    height: 2,
    backgroundColor: "#00A651",
    shadowColor: "#00A651",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 4,
  },
  // Success overlay
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 166, 81, 0.3)",
  },
  successCheck: {
    fontSize: 56,
    color: "#FFFFFF",
    fontWeight: "800",
  },
  // Header
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 16,
  },
  headerCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  headerCloseIcon: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  headerSubtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    marginTop: 2,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  // Bottom panel
  bottomPanel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 48,
    paddingTop: 24,
    backgroundColor: "rgba(0,0,0,0.6)",
    gap: 16,
    alignItems: "center",
  },
  scanHint: {
    alignItems: "center",
    gap: 6,
  },
  scanHintText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
  },
  scanHintSub: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    textAlign: "center",
  },
  scannedResult: {
    alignItems: "center",
    gap: 4,
  },
  scannedLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontWeight: "500",
  },
  scannedCode: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  scannedStatus: {
    color: "#00A651",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },
  rescanButton: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.5)",
  },
  rescanButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  // Permission screen
  permissionContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 16,
  },
  permissionEmoji: {
    fontSize: 64,
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  permissionSubtitle: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  permissionButton: {
    marginTop: 8,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 14,
    width: "100%",
    alignItems: "center",
  },
  permissionButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  cancelLink: {
    paddingVertical: 8,
  },
  cancelLinkText: {
    fontSize: 15,
    fontWeight: "600",
  },
  // Web fallback
  webFallback: {
    margin: 32,
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    gap: 14,
  },
  webFallbackEmoji: {
    fontSize: 52,
  },
  webFallbackTitle: {
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
  },
  webFallbackSubtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  closeButton: {
    marginTop: 8,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
  },
  closeButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  // Continuous / batch mode
  batchCounter: {
    backgroundColor: "rgba(0, 166, 81, 0.25)",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: "center",
    gap: 2,
    width: "100%",
  },
  batchCounterText: {
    color: "#00E676",
    fontSize: 15,
    fontWeight: "800",
    textAlign: "center",
  },
  batchCounterSub: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 11,
    textAlign: "center",
  },
  batchDoneButton: {
    backgroundColor: "#00A651",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 24,
    width: "100%",
    alignItems: "center",
  },
  batchDoneButtonDisabled: {
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  batchDoneButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
});
