// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolWeight, SymbolViewProps } from "expo-symbols";
import { ComponentProps } from "react";
import { OpaqueColorValue, type StyleProp, type TextStyle } from "react-native";

type IconMapping = Record<SymbolViewProps["name"], ComponentProps<typeof MaterialIcons>["name"]>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * SF Symbols to Material Icons mappings for Ferretería POS
 */
const MAPPING = {
  // Navigation
  "house.fill": "home",
  "cart.fill": "shopping-cart",
  "doc.text.fill": "receipt",
  "gearshape.fill": "settings",
  "chart.bar.fill": "bar-chart",
  // Actions
  "plus": "add",
  "minus": "remove",
  "trash.fill": "delete",
  "pencil": "edit",
  "magnifyingglass": "search",
  "xmark": "close",
  "checkmark": "check",
  "checkmark.circle.fill": "check-circle",
  "arrow.left": "arrow-back",
  "arrow.right": "arrow-forward",
  "paperplane.fill": "send",
  // Products
  "tag.fill": "local-offer",
  "cube.fill": "inventory",
  "barcode": "qr-code",
  "camera.fill": "camera-alt",
  // Finance
  "creditcard.fill": "credit-card",
  "banknote.fill": "payments",
  "dollarsign.circle.fill": "attach-money",
  // Status
  "exclamationmark.triangle.fill": "warning",
  "info.circle.fill": "info",
  "bell.fill": "notifications",
  // Misc
  "person.fill": "person",
  "person.2.fill": "group",
  "clock.fill": "schedule",
  "lock.fill": "lock",
  "lock.open.fill": "lock-open",
  "chevron.right": "chevron-right",
  "chevron.left.forwardslash.chevron.right": "code",
  "ellipsis": "more-horiz",
  "square.and.arrow.up": "share",
  "printer.fill": "print",
  "envelope.fill": "email",
} as IconMapping;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
