import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  FlatList,
  Alert,
  Platform,
} from "react-native";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { formatPrice } from "@/lib/data";

// CFDI 4.0 Catálogos SAT
const CFDI_USES = [
  { key: "G01", label: "Adquisición de mercancias" },
  { key: "G02", label: "Devoluciones, descuentos o bonificaciones" },
  { key: "G03", label: "Gastos en general" },
  { key: "I01", label: "Construcciones" },
  { key: "I02", label: "Mobilario y equipo de oficina por inversiones" },
  { key: "I03", label: "Equipo de transporte" },
  { key: "I04", label: "Equipo de computo y accesorios" },
  { key: "I05", label: "Dados, troqueles, moldes, matrices y herramental" },
  { key: "I06", label: "Comunicaciones telefónicas" },
  { key: "I08", label: "Otra maquinaria y equipo" },
  { key: "D01", label: "Honorarios médicos, dentales y gastos hospitalarios" },
  { key: "D10", label: "Pagos por servicios educativos (colegiaturas)" },
  { key: "S01", label: "Sin efectos fiscales" },
  { key: "CP01", label: "Pagos" },
  { key: "CN01", label: "Nómina" },
];

const FISCAL_REGIMES = [
  { key: "601", label: "General de Ley Personas Morales" },
  { key: "603", label: "Personas Morales con Fines no Lucrativos" },
  { key: "605", label: "Sueldos y Salarios e Ingresos Asimilados a Salarios" },
  { key: "606", label: "Arrendamiento" },
  { key: "607", label: "Régimen de Enajenación o Adquisición de Bienes" },
  { key: "608", label: "Demás ingresos" },
  { key: "609", label: "Consolidación" },
  { key: "610", label: "Residentes en el Extranjero sin Establecimiento Permanente en México" },
  { key: "611", label: "Ingresos por Dividendos (socios y accionistas)" },
  { key: "612", label: "Personas Físicas con Actividades Empresariales y Profesionales" },
  { key: "614", label: "Ingresos por intereses" },
  { key: "615", label: "Régimen de los ingresos por obtención de premios" },
  { key: "616", label: "Sin obligaciones fiscales" },
  { key: "620", label: "Sociedades Cooperativas de Producción que optan por diferir sus ingresos" },
  { key: "621", label: "Incorporación Fiscal" },
  { key: "622", label: "Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras" },
  { key: "623", label: "Opcional para Grupos de Sociedades" },
  { key: "624", label: "Coordinados" },
  { key: "625", label: "Régimen de las Actividades Empresariales con ingresos a través de Plataformas Tecnológicas" },
  { key: "626", label: "Régimen Simplificado de Confianza" },
];

export interface CFDIInvoice {
  id: string;
  folio: string;
  serie: string;
  rfc: string;
  businessName: string;
  email: string;
  cfdiUse: string;
  cfdiUseLabel: string;
  fiscalRegime: string;
  fiscalRegimeLabel: string;
  postalCode: string;
  subtotal: number;
  tax: number;
  total: number;
  concept: string;
  status: "pending" | "generated" | "sent" | "cancelled";
  createdAt: string;
  xmlContent?: string;
}

const INVOICES_STORAGE_KEY = "@ferreteria_pos_invoices";
const FOLIO_STORAGE_KEY = "@ferreteria_pos_folio";

async function getNextFolio(): Promise<string> {
  const current = await AsyncStorage.getItem(FOLIO_STORAGE_KEY);
  const next = (parseInt(current ?? "0", 10) + 1);
  await AsyncStorage.setItem(FOLIO_STORAGE_KEY, next.toString());
  return next.toString().padStart(8, "0");
}

function generateCFDIXML(invoice: CFDIInvoice): string {
  const now = new Date().toISOString().replace(/\.\d+Z$/, "");
  const subtotalFormatted = (invoice.subtotal / 100).toFixed(2);
  const taxFormatted = (invoice.tax / 100).toFixed(2);
  const totalFormatted = (invoice.total / 100).toFixed(2);

  return `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante
  xmlns:cfdi="http://www.sat.gob.mx/cfd/4"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.sat.gob.mx/cfd/4 http://www.sat.gob.mx/sitio_internet/cfd/4/cfdv40.xsd"
  Version="4.0"
  Serie="${invoice.serie}"
  Folio="${invoice.folio}"
  Fecha="${now}"
  Sello="[SELLO_DIGITAL]"
  FormaPago="01"
  NoCertificado="[NO_CERTIFICADO]"
  Certificado="[CERTIFICADO]"
  SubTotal="${subtotalFormatted}"
  Moneda="MXN"
  Total="${totalFormatted}"
  TipoDeComprobante="I"
  Exportacion="01"
  MetodoPago="PUE"
  LugarExpedicion="${invoice.postalCode}">
  <cfdi:Emisor
    Rfc="FERR123456XYZ"
    Nombre="FERRETERIA POS SA DE CV"
    RegimenFiscal="601"/>
  <cfdi:Receptor
    Rfc="${invoice.rfc}"
    Nombre="${invoice.businessName}"
    DomicilioFiscalReceptor="${invoice.postalCode}"
    RegimenFiscalReceptor="${invoice.fiscalRegime}"
    UsoCFDI="${invoice.cfdiUse}"/>
  <cfdi:Conceptos>
    <cfdi:Concepto
      ClaveProdServ="43231500"
      Cantidad="1"
      ClaveUnidad="ACT"
      Descripcion="${invoice.concept}"
      ValorUnitario="${subtotalFormatted}"
      Importe="${subtotalFormatted}"
      ObjetoImp="02">
      <cfdi:Impuestos>
        <cfdi:Traslados>
          <cfdi:Traslado
            Base="${subtotalFormatted}"
            Impuesto="002"
            TipoFactor="Tasa"
            TasaOCuota="0.160000"
            Importe="${taxFormatted}"/>
        </cfdi:Traslados>
      </cfdi:Impuestos>
    </cfdi:Concepto>
  </cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosTrasladados="${taxFormatted}">
    <cfdi:Traslados>
      <cfdi:Traslado
        Base="${subtotalFormatted}"
        Impuesto="002"
        TipoFactor="Tasa"
        TasaOCuota="0.160000"
        Importe="${taxFormatted}"/>
    </cfdi:Traslados>
  </cfdi:Impuestos>
</cfdi:Comprobante>`;
}

function validateRFC(rfc: string): boolean {
  const rfcPattern = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/;
  return rfcPattern.test(rfc.toUpperCase().trim());
}

const STATUS_COLORS: Record<CFDIInvoice["status"], string> = {
  pending: "#F59E0B",
  generated: "#0057B8",
  sent: "#00A651",
  cancelled: "#DC2626",
};

const STATUS_LABELS: Record<CFDIInvoice["status"], string> = {
  pending: "Pendiente",
  generated: "Generada",
  sent: "Enviada",
  cancelled: "Cancelada",
};

export default function InvoiceScreen() {
  const colors = useColors();
  const [activeTab, setActiveTab] = useState<"new" | "history">("new");
  const [invoices, setInvoices] = useState<CFDIInvoice[]>([]);
  const [showCFDIUsePicker, setShowCFDIUsePicker] = useState(false);
  const [showRegimePicker, setShowRegimePicker] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Form state
  const [rfc, setRfc] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [selectedCFDIUse, setSelectedCFDIUse] = useState(CFDI_USES[0]);
  const [selectedRegime, setSelectedRegime] = useState(FISCAL_REGIMES[11]); // 612 default
  const [concept, setConcept] = useState("Compra de materiales de ferretería y plomería");
  const [subtotal, setSubtotal] = useState("");

  const loadInvoices = useCallback(async () => {
    const data = await AsyncStorage.getItem(INVOICES_STORAGE_KEY);
    if (data) setInvoices(JSON.parse(data));
  }, []);

  React.useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const handleGenerateInvoice = useCallback(async () => {
    // Validate
    if (!validateRFC(rfc)) {
      Alert.alert("RFC inválido", "Ingresa un RFC válido (ej: ABC123456XYZ)");
      return;
    }
    if (!businessName.trim()) {
      Alert.alert("Error", "Ingresa la razón social del receptor");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      Alert.alert("Error", "Ingresa un correo electrónico válido");
      return;
    }
    if (!postalCode.trim() || postalCode.length !== 5) {
      Alert.alert("Error", "Ingresa el código postal (5 dígitos)");
      return;
    }
    const subtotalNum = parseFloat(subtotal) * 100;
    if (isNaN(subtotalNum) || subtotalNum <= 0) {
      Alert.alert("Error", "Ingresa un monto válido");
      return;
    }

    setIsGenerating(true);
    try {
      const folio = await getNextFolio();
      const taxNum = Math.round(subtotalNum * 0.16);
      const totalNum = subtotalNum + taxNum;

      const newInvoice: CFDIInvoice = {
        id: Date.now().toString(),
        folio,
        serie: "A",
        rfc: rfc.toUpperCase().trim(),
        businessName: businessName.trim(),
        email: email.trim(),
        cfdiUse: selectedCFDIUse.key,
        cfdiUseLabel: selectedCFDIUse.label,
        fiscalRegime: selectedRegime.key,
        fiscalRegimeLabel: selectedRegime.label,
        postalCode: postalCode.trim(),
        subtotal: subtotalNum,
        tax: taxNum,
        total: totalNum,
        concept: concept.trim(),
        status: "generated",
        createdAt: new Date().toISOString(),
      };

      newInvoice.xmlContent = generateCFDIXML(newInvoice);

      const updatedInvoices = [newInvoice, ...invoices];
      await AsyncStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(updatedInvoices));
      setInvoices(updatedInvoices);

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      Alert.alert(
        "✅ Factura generada",
        `Folio: A-${folio}\nRFC: ${newInvoice.rfc}\nTotal: ${formatPrice(totalNum)}\n\nEl XML CFDI 4.0 ha sido generado correctamente.`,
        [
          { text: "Ver historial", onPress: () => setActiveTab("history") },
          { text: "Nueva factura", style: "cancel" },
        ]
      );

      // Reset form
      setRfc("");
      setBusinessName("");
      setEmail("");
      setPostalCode("");
      setSubtotal("");
      setConcept("Compra de materiales de ferretería y plomería");
    } catch (err) {
      Alert.alert("Error", "No se pudo generar la factura. Intenta de nuevo.");
    } finally {
      setIsGenerating(false);
    }
  }, [rfc, businessName, email, postalCode, subtotal, concept, selectedCFDIUse, selectedRegime, invoices]);

  const handleCancelInvoice = useCallback(async (invoiceId: string) => {
    Alert.alert("Cancelar factura", "¿Deseas cancelar esta factura?", [
      { text: "No", style: "cancel" },
      {
        text: "Sí, cancelar",
        style: "destructive",
        onPress: async () => {
          const updated = invoices.map((inv) =>
            inv.id === invoiceId ? { ...inv, status: "cancelled" as const } : inv
          );
          await AsyncStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(updated));
          setInvoices(updated);
        },
      },
    ]);
  }, [invoices]);

  const renderInvoice = useCallback(({ item }: { item: CFDIInvoice }) => (
    <View style={[styles.invoiceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.invoiceHeader}>
        <View>
          <Text style={[styles.invoiceFolio, { color: colors.primary }]}>
            {item.serie}-{item.folio}
          </Text>
          <Text style={[styles.invoiceDate, { color: colors.muted }]}>
            {new Date(item.createdAt).toLocaleDateString("es-MX", {
              day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
            })}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + "20" }]}>
          <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>
            {STATUS_LABELS[item.status]}
          </Text>
        </View>
      </View>
      <View style={[styles.invoiceDivider, { backgroundColor: colors.border }]} />
      <View style={styles.invoiceBody}>
        <Text style={[styles.invoiceRFC, { color: colors.foreground }]}>{item.rfc}</Text>
        <Text style={[styles.invoiceName, { color: colors.muted }]} numberOfLines={1}>{item.businessName}</Text>
        <Text style={[styles.invoiceTotal, { color: colors.foreground }]}>{formatPrice(item.total)}</Text>
      </View>
      {item.status !== "cancelled" && (
        <TouchableOpacity
          style={[styles.cancelInvoiceBtn, { borderColor: colors.error }]}
          onPress={() => handleCancelInvoice(item.id)}
        >
          <Text style={[styles.cancelInvoiceBtnText, { color: colors.error }]}>Cancelar</Text>
        </TouchableOpacity>
      )}
    </View>
  ), [colors, handleCancelInvoice]);

  return (
    <ScreenContainer containerClassName="bg-background">
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <Text style={styles.headerTitle}>Facturación CFDI 4.0</Text>
        <Text style={styles.headerSubtitle}>Sistema de comprobantes fiscales</Text>
      </View>

      {/* Tabs */}
      <View style={[styles.tabs, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "new" && { borderBottomColor: colors.primary, borderBottomWidth: 2.5 }]}
          onPress={() => setActiveTab("new")}
        >
          <Text style={[styles.tabText, { color: activeTab === "new" ? colors.primary : colors.muted }]}>
            Nueva factura
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "history" && { borderBottomColor: colors.primary, borderBottomWidth: 2.5 }]}
          onPress={() => { setActiveTab("history"); loadInvoices(); }}
        >
          <Text style={[styles.tabText, { color: activeTab === "history" ? colors.primary : colors.muted }]}>
            Historial ({invoices.length})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === "new" ? (
        <ScrollView contentContainerStyle={styles.formContainer} showsVerticalScrollIndicator={false}>
          {/* Datos del receptor */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Datos del Receptor</Text>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>RFC *</Text>
              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="XAXX010101000"
                placeholderTextColor={colors.muted}
                value={rfc}
                onChangeText={(t) => setRfc(t.toUpperCase())}
                autoCapitalize="characters"
                maxLength={13}
                returnKeyType="next"
              />
              {rfc.length > 0 && (
                <Text style={[styles.fieldHint, { color: validateRFC(rfc) ? colors.success : colors.error }]}>
                  {validateRFC(rfc) ? "✓ RFC válido" : "RFC inválido (ej: ABC123456XYZ)"}
                </Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>Razón Social *</Text>
              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="EMPRESA SA DE CV"
                placeholderTextColor={colors.muted}
                value={businessName}
                onChangeText={setBusinessName}
                autoCapitalize="characters"
                returnKeyType="next"
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>Correo electrónico *</Text>
              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="facturacion@empresa.com"
                placeholderTextColor={colors.muted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="next"
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>Código Postal *</Text>
              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="78000"
                placeholderTextColor={colors.muted}
                value={postalCode}
                onChangeText={setPostalCode}
                keyboardType="numeric"
                maxLength={5}
                returnKeyType="next"
              />
            </View>
          </View>

          {/* Datos fiscales */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Datos Fiscales</Text>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>Uso de CFDI *</Text>
              <TouchableOpacity
                style={[styles.picker, { borderColor: colors.border, backgroundColor: colors.background }]}
                onPress={() => setShowCFDIUsePicker(true)}
              >
                <Text style={[styles.pickerText, { color: colors.foreground }]} numberOfLines={1}>
                  [{selectedCFDIUse.key}] {selectedCFDIUse.label}
                </Text>
                <Text style={{ color: colors.muted }}>▼</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>Régimen Fiscal *</Text>
              <TouchableOpacity
                style={[styles.picker, { borderColor: colors.border, backgroundColor: colors.background }]}
                onPress={() => setShowRegimePicker(true)}
              >
                <Text style={[styles.pickerText, { color: colors.foreground }]} numberOfLines={1}>
                  [{selectedRegime.key}] {selectedRegime.label}
                </Text>
                <Text style={{ color: colors.muted }}>▼</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Datos de la venta */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Datos de la Venta</Text>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>Concepto *</Text>
              <TextInput
                style={[styles.inputMultiline, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="Descripción de los bienes o servicios"
                placeholderTextColor={colors.muted}
                value={concept}
                onChangeText={setConcept}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>Subtotal (sin IVA) *</Text>
              <TextInput
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="0.00"
                placeholderTextColor={colors.muted}
                value={subtotal}
                onChangeText={setSubtotal}
                keyboardType="decimal-pad"
                returnKeyType="done"
              />
              {subtotal && !isNaN(parseFloat(subtotal)) && (
                <View style={[styles.taxPreview, { backgroundColor: colors.background }]}>
                  <View style={styles.taxRow}>
                    <Text style={[styles.taxLabel, { color: colors.muted }]}>Subtotal:</Text>
                    <Text style={[styles.taxValue, { color: colors.foreground }]}>{formatPrice(parseFloat(subtotal) * 100)}</Text>
                  </View>
                  <View style={styles.taxRow}>
                    <Text style={[styles.taxLabel, { color: colors.muted }]}>IVA (16%):</Text>
                    <Text style={[styles.taxValue, { color: colors.foreground }]}>{formatPrice(parseFloat(subtotal) * 16)}</Text>
                  </View>
                  <View style={[styles.taxRow, styles.totalTaxRow]}>
                    <Text style={[styles.taxLabel, { color: colors.foreground, fontWeight: "700" }]}>Total:</Text>
                    <Text style={[styles.taxValue, { color: colors.primary, fontWeight: "800" }]}>{formatPrice(parseFloat(subtotal) * 116)}</Text>
                  </View>
                </View>
              )}
            </View>
          </View>

          {/* Generate button */}
          <TouchableOpacity
            style={[styles.generateBtn, { backgroundColor: isGenerating ? colors.muted : colors.primary }]}
            onPress={handleGenerateInvoice}
            disabled={isGenerating}
          >
            <Text style={styles.generateBtnText}>
              {isGenerating ? "Generando..." : "📄 Generar Factura CFDI 4.0"}
            </Text>
          </TouchableOpacity>

          <View style={[styles.satNotice, { backgroundColor: colors.warning + "15", borderColor: colors.warning }]}>
            <Text style={[styles.satNoticeText, { color: colors.foreground }]}>
              ⚠️ Este sistema genera XML CFDI 4.0 conforme a las especificaciones del SAT. Para timbrado oficial, se requiere certificado digital (e.firma) y PAC autorizado.
            </Text>
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={invoices}
          renderItem={renderInvoice}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.historyList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyHistory}>
              <Text style={styles.emptyEmoji}>📄</Text>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Sin facturas</Text>
              <Text style={[styles.emptySubtitle, { color: colors.muted }]}>
                Las facturas generadas aparecerán aquí
              </Text>
            </View>
          }
        />
      )}

      {/* CFDI Use Picker Modal */}
      <Modal visible={showCFDIUsePicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.pickerModal, { backgroundColor: colors.surface }]}>
            <View style={styles.pickerModalHeader}>
              <Text style={[styles.pickerModalTitle, { color: colors.foreground }]}>Uso de CFDI</Text>
              <TouchableOpacity onPress={() => setShowCFDIUsePicker(false)}>
                <Text style={[styles.pickerModalClose, { color: colors.primary }]}>Cerrar</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={CFDI_USES}
              keyExtractor={(item) => item.key}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.pickerOption,
                    { borderBottomColor: colors.border },
                    selectedCFDIUse.key === item.key && { backgroundColor: colors.primary + "15" },
                  ]}
                  onPress={() => { setSelectedCFDIUse(item); setShowCFDIUsePicker(false); }}
                >
                  <Text style={[styles.pickerOptionKey, { color: colors.primary }]}>{item.key}</Text>
                  <Text style={[styles.pickerOptionLabel, { color: colors.foreground }]}>{item.label}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Fiscal Regime Picker Modal */}
      <Modal visible={showRegimePicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.pickerModal, { backgroundColor: colors.surface }]}>
            <View style={styles.pickerModalHeader}>
              <Text style={[styles.pickerModalTitle, { color: colors.foreground }]}>Régimen Fiscal</Text>
              <TouchableOpacity onPress={() => setShowRegimePicker(false)}>
                <Text style={[styles.pickerModalClose, { color: colors.primary }]}>Cerrar</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={FISCAL_REGIMES}
              keyExtractor={(item) => item.key}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.pickerOption,
                    { borderBottomColor: colors.border },
                    selectedRegime.key === item.key && { backgroundColor: colors.primary + "15" },
                  ]}
                  onPress={() => { setSelectedRegime(item); setShowRegimePicker(false); }}
                >
                  <Text style={[styles.pickerOptionKey, { color: colors.primary }]}>{item.key}</Text>
                  <Text style={[styles.pickerOptionLabel, { color: colors.foreground }]}>{item.label}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "rgba(255,255,255,0.75)",
    marginTop: 2,
  },
  tabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "700",
  },
  formContainer: {
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  section: {
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 4,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  fieldHint: {
    fontSize: 11,
    fontWeight: "500",
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: "500",
  },
  inputMultiline: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: "top",
  },
  picker: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pickerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    marginRight: 8,
  },
  taxPreview: {
    borderRadius: 10,
    padding: 12,
    gap: 6,
    marginTop: 4,
  },
  taxRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  totalTaxRow: {
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.08)",
  },
  taxLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  taxValue: {
    fontSize: 13,
    fontWeight: "600",
  },
  generateBtn: {
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: "center",
  },
  generateBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  satNotice: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
  },
  satNoticeText: {
    fontSize: 12,
    lineHeight: 18,
  },
  historyList: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  invoiceCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  invoiceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  invoiceFolio: {
    fontSize: 16,
    fontWeight: "800",
  },
  invoiceDate: {
    fontSize: 11,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  invoiceDivider: {
    height: 1,
  },
  invoiceBody: {
    gap: 2,
  },
  invoiceRFC: {
    fontSize: 14,
    fontWeight: "700",
  },
  invoiceName: {
    fontSize: 12,
    fontWeight: "500",
  },
  invoiceTotal: {
    fontSize: 18,
    fontWeight: "800",
    marginTop: 4,
  },
  cancelInvoiceBtn: {
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1.5,
  },
  cancelInvoiceBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  emptyHistory: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 8,
  },
  emptyEmoji: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 32,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  pickerModal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "70%",
  },
  pickerModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.08)",
  },
  pickerModalTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  pickerModalClose: {
    fontSize: 15,
    fontWeight: "700",
  },
  pickerOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    gap: 12,
  },
  pickerOptionKey: {
    fontSize: 13,
    fontWeight: "700",
    width: 40,
  },
  pickerOptionLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
  },
});
