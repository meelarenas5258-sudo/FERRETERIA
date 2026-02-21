/**
 * Customers Screen — Customer catalog with RFC validation and CFDI pre-fill
 */
import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ScrollView,
  Platform,
} from "react-native";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useCustomers, type Customer, type CustomerFormData } from "@/contexts/CustomersContext";
import { formatPrice } from "@/lib/data";

// ─── SAT Catalogs ─────────────────────────────────────────────────────────────

const TAX_REGIMES = [
  { code: "601", label: "General de Ley Personas Morales" },
  { code: "603", label: "Personas Morales con Fines no Lucrativos" },
  { code: "605", label: "Sueldos y Salarios e Ingresos Asimilados" },
  { code: "606", label: "Arrendamiento" },
  { code: "612", label: "Personas Físicas con Actividades Empresariales" },
  { code: "616", label: "Sin obligaciones fiscales" },
  { code: "621", label: "Incorporación Fiscal" },
  { code: "625", label: "Régimen de las Actividades Empresariales con ingresos" },
  { code: "626", label: "Régimen Simplificado de Confianza" },
];

const CFDI_USES = [
  { code: "G01", label: "Adquisición de mercancias" },
  { code: "G02", label: "Devoluciones, descuentos o bonificaciones" },
  { code: "G03", label: "Gastos en general" },
  { code: "I01", label: "Construcciones" },
  { code: "I02", label: "Mobilario y equipo de oficina" },
  { code: "I03", label: "Equipo de transporte" },
  { code: "I06", label: "Comunicaciones telefónicas" },
  { code: "P01", label: "Por definir" },
];

// ─── Customer Card ─────────────────────────────────────────────────────────────

function CustomerCard({
  customer,
  onSelect,
  onEdit,
  onDelete,
  colors,
}: {
  customer: Customer;
  onSelect: (c: Customer) => void;
  onEdit: (c: Customer) => void;
  onDelete: (c: Customer) => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <TouchableOpacity
        style={styles.cardMain}
        onPress={() => onSelect(customer)}
        activeOpacity={0.7}
      >
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>
            {customer.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={[styles.cardName, { color: colors.foreground }]} numberOfLines={1}>
            {customer.name}
          </Text>
          <Text style={[styles.cardRfc, { color: colors.primary }]}>{customer.rfc}</Text>
          <Text style={[styles.cardEmail, { color: colors.muted }]} numberOfLines={1}>
            {customer.email}
          </Text>
          <View style={styles.cardStats}>
            <Text style={[styles.cardStat, { color: colors.muted }]}>
              🛒 {customer.totalPurchases} compras
            </Text>
            <Text style={[styles.cardStat, { color: colors.success }]}>
              {formatPrice(customer.totalSpent)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
      <View style={[styles.cardActions, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.cardActionBtn, { backgroundColor: colors.primary + "15" }]}
          onPress={() => onEdit(customer)}
        >
          <Text style={[styles.cardActionText, { color: colors.primary }]}>✏️ Editar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.cardActionBtn, { backgroundColor: "#EF444415" }]}
          onPress={() => onDelete(customer)}
        >
          <Text style={[styles.cardActionText, { color: "#EF4444" }]}>🗑️ Eliminar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Customer Form Modal ──────────────────────────────────────────────────────

function CustomerFormModal({
  visible,
  initial,
  onSave,
  onClose,
  colors,
}: {
  visible: boolean;
  initial: Customer | null;
  onSave: (data: CustomerFormData) => Promise<void>;
  onClose: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [rfc, setRfc] = useState(initial?.rfc ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [taxRegime, setTaxRegime] = useState(initial?.taxRegime ?? "601");
  const [cfdiUse, setCfdiUse] = useState(initial?.cfdiUse ?? "G03");
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (visible) {
      setName(initial?.name ?? "");
      setRfc(initial?.rfc ?? "");
      setEmail(initial?.email ?? "");
      setPhone(initial?.phone ?? "");
      setAddress(initial?.address ?? "");
      setTaxRegime(initial?.taxRegime ?? "601");
      setCfdiUse(initial?.cfdiUse ?? "G03");
    }
  }, [visible, initial]);

  const handleSave = async () => {
    if (!name.trim()) { Alert.alert("Error", "El nombre es obligatorio"); return; }
    if (!rfc.trim()) { Alert.alert("Error", "El RFC es obligatorio"); return; }
    setSaving(true);
    await onSave({ name: name.trim(), rfc: rfc.trim().toUpperCase(), email: email.trim(), phone: phone.trim(), address: address.trim(), taxRegime, cfdiUse });
    setSaving(false);
  };

  const Field = ({ label, value, onChange, placeholder, keyboardType = "default", autoCapitalize = "sentences" }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; keyboardType?: any; autoCapitalize?: any }) => (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.muted }]}>{label}</Text>
      <TextInput
        style={[styles.fieldInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        returnKeyType="next"
      />
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose}>
            <Text style={[styles.modalCancel, { color: colors.error }]}>Cancelar</Text>
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>
            {initial ? "Editar cliente" : "Nuevo cliente"}
          </Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            <Text style={[styles.modalSave, { color: saving ? colors.muted : colors.primary }]}>
              {saving ? "..." : "Guardar"}
            </Text>
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={styles.modalBody}>
          <Field label="Nombre / Razón social *" value={name} onChange={setName} placeholder="Ej: Constructora Pérez SA de CV" />
          <Field label="RFC *" value={rfc} onChange={(v: string) => setRfc(v.toUpperCase())} placeholder="Ej: CPE980101ABC" autoCapitalize="characters" />
          <Field label="Correo electrónico" value={email} onChange={setEmail} placeholder="facturacion@empresa.com" keyboardType="email-address" autoCapitalize="none" />
          <Field label="Teléfono" value={phone} onChange={setPhone} placeholder="5512345678" keyboardType="phone-pad" />
          <Field label="Domicilio fiscal" value={address} onChange={setAddress} placeholder="Calle, número, colonia, ciudad" />

          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Régimen fiscal</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {TAX_REGIMES.map((r) => (
                <TouchableOpacity
                  key={r.code}
                  style={[styles.chip, { backgroundColor: taxRegime === r.code ? colors.primary : colors.surface, borderColor: taxRegime === r.code ? colors.primary : colors.border }]}
                  onPress={() => setTaxRegime(r.code)}
                >
                  <Text style={[styles.chipText, { color: taxRegime === r.code ? "#fff" : colors.foreground }]}>
                    {r.code} — {r.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Uso CFDI por defecto</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {CFDI_USES.map((u) => (
                <TouchableOpacity
                  key={u.code}
                  style={[styles.chip, { backgroundColor: cfdiUse === u.code ? colors.primary : colors.surface, borderColor: cfdiUse === u.code ? colors.primary : colors.border }]}
                  onPress={() => setCfdiUse(u.code)}
                >
                  <Text style={[styles.chipText, { color: cfdiUse === u.code ? "#fff" : colors.foreground }]}>
                    {u.code} — {u.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function CustomersScreen() {
  const colors = useColors();
  const {
    customers,
    selectedCustomer,
    selectCustomer,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    searchCustomers,
  } = useCustomers();

  const [query, setQuery] = useState("");
  const [formVisible, setFormVisible] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const filtered = useMemo(() => searchCustomers(query), [searchCustomers, query]);

  const handleSelect = useCallback((c: Customer) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    selectCustomer(selectedCustomer?.id === c.id ? null : c);
    Alert.alert(
      selectedCustomer?.id === c.id ? "Cliente deseleccionado" : "✅ Cliente seleccionado",
      selectedCustomer?.id === c.id
        ? "Se facturará como público en general"
        : `${c.name} (${c.rfc}) seleccionado para facturación`,
      [{ text: "OK" }]
    );
  }, [selectedCustomer, selectCustomer]);

  const handleEdit = useCallback((c: Customer) => {
    setEditingCustomer(c);
    setFormVisible(true);
  }, []);

  const handleDelete = useCallback((c: Customer) => {
    Alert.alert(
      "Eliminar cliente",
      `¿Eliminar a ${c.name}? Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => deleteCustomer(c.id),
        },
      ]
    );
  }, [deleteCustomer]);

  const handleSave = useCallback(async (data: CustomerFormData) => {
    if (editingCustomer) {
      await updateCustomer(editingCustomer.id, data);
      setFormVisible(false);
      setEditingCustomer(null);
    } else {
      const result = await addCustomer(data);
      if (result.ok) {
        setFormVisible(false);
      } else {
        Alert.alert("Error al guardar", result.error ?? "Verifica los datos e intenta de nuevo");
      }
    }
  }, [editingCustomer, addCustomer, updateCustomer]);

  const renderItem = useCallback(({ item }: { item: Customer }) => (
    <CustomerCard
      customer={item}
      onSelect={handleSelect}
      onEdit={handleEdit}
      onDelete={handleDelete}
      colors={colors}
    />
  ), [handleSelect, handleEdit, handleDelete, colors]);

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>👥 Clientes</Text>
            <Text style={styles.headerSubtitle}>{customers.length} registrados</Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => { setEditingCustomer(null); setFormVisible(true); }}
          >
            <Text style={styles.addBtnText}>+ Nuevo</Text>
          </TouchableOpacity>
        </View>

        {/* Selected customer banner */}
        {selectedCustomer && (
          <View style={[styles.selectedBanner, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
            <Text style={styles.selectedBannerText}>
              ✅ Facturando a: {selectedCustomer.name} ({selectedCustomer.rfc})
            </Text>
            <TouchableOpacity onPress={() => selectCustomer(null)}>
              <Text style={styles.selectedBannerClear}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Search */}
        <View style={[styles.searchBar, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: "#fff" }]}
            placeholder="Buscar por nombre, RFC o correo..."
            placeholderTextColor="rgba(255,255,255,0.6)"
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      {/* Stats row */}
      <View style={[styles.statsRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{customers.length}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Total</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.success }]}>
            {formatPrice(customers.reduce((s, c) => s + c.totalSpent, 0))}
          </Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Facturado</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.warning }]}>
            {customers.reduce((s, c) => s + c.totalPurchases, 0)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Compras</Text>
        </View>
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>👥</Text>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Sin clientes</Text>
            <Text style={[styles.emptySubtitle, { color: colors.muted }]}>
              {query ? "No se encontraron clientes con ese criterio" : "Agrega tu primer cliente para facturar"}
            </Text>
            {!query && (
              <TouchableOpacity
                style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
                onPress={() => { setEditingCustomer(null); setFormVisible(true); }}
              >
                <Text style={styles.emptyBtnText}>+ Agregar cliente</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* Form Modal */}
      <CustomerFormModal
        visible={formVisible}
        initial={editingCustomer}
        onSave={handleSave}
        onClose={() => { setFormVisible(false); setEditingCustomer(null); }}
        colors={colors}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  headerTitle: { fontSize: 22, fontWeight: "800", color: "#fff" },
  headerSubtitle: { fontSize: 12, color: "rgba(255,255,255,0.75)", marginTop: 1 },
  addBtn: { backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  addBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  selectedBanner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 8, borderRadius: 8, marginBottom: 8 },
  selectedBannerText: { color: "#fff", fontSize: 12, fontWeight: "600", flex: 1 },
  selectedBannerClear: { color: "#fff", fontSize: 16, marginLeft: 8 },
  searchBar: { flexDirection: "row", alignItems: "center", borderRadius: 10, paddingHorizontal: 12, height: 40 },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 14, height: 40 },
  statsRow: { flexDirection: "row", paddingVertical: 12, borderBottomWidth: 1 },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 16, fontWeight: "700" },
  statLabel: { fontSize: 11, marginTop: 2 },
  statDivider: { width: 1, marginVertical: 4 },
  list: { padding: 16, gap: 12 },
  card: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  cardMain: { flexDirection: "row", padding: 12, gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 20, fontWeight: "700" },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: "700", marginBottom: 2 },
  cardRfc: { fontSize: 12, fontWeight: "600", marginBottom: 2 },
  cardEmail: { fontSize: 12, marginBottom: 4 },
  cardStats: { flexDirection: "row", gap: 12 },
  cardStat: { fontSize: 12 },
  cardActions: { flexDirection: "row", borderTopWidth: 1 },
  cardActionBtn: { flex: 1, paddingVertical: 8, alignItems: "center" },
  cardActionText: { fontSize: 13, fontWeight: "600" },
  empty: { alignItems: "center", paddingTop: 60, paddingHorizontal: 32 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: "700", marginBottom: 6 },
  emptySubtitle: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  emptyBtn: { marginTop: 20, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  emptyBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  // Form Modal
  modalContainer: { flex: 1 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, borderBottomWidth: 1 },
  modalTitle: { fontSize: 17, fontWeight: "700" },
  modalCancel: { fontSize: 15 },
  modalSave: { fontSize: 15, fontWeight: "700" },
  modalBody: { padding: 16, gap: 4, paddingBottom: 40 },
  field: { marginBottom: 16 },
  fieldLabel: { fontSize: 12, fontWeight: "600", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  fieldInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  chipScroll: { marginTop: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  chipText: { fontSize: 12, fontWeight: "600" },
});
