import { FontAwesome } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { Colors } from "../constants/design";
import { formatDistance, formatMinutes } from "../lib/geo";

export default function DistanceRow({
  icon,
  label,
  value,
  missing,
  showEta = true,
  highlight = false,
}) {
  return (
    <View style={styles.row}>
      <FontAwesome
        name={icon}
        size={13}
        color={highlight ? Colors.accent : Colors.primaryDark}
        style={styles.icon}
      />
      <Text style={[styles.label, highlight && styles.highlight]}>{label}</Text>
      {value ? (
        <Text style={styles.value}>
          {formatDistance(value.km)}
          {showEta ? ` · about ${formatMinutes(value.minutes)}` : ""}
        </Text>
      ) : (
        <Text style={styles.missing}>{missing}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 5,
  },
  icon: {
    width: 16,
    textAlign: "center",
  },
  label: {
    flex: 1,
    color: Colors.muted,
    fontSize: 12.5,
  },
  highlight: {
    color: Colors.accent,
    fontWeight: "700",
  },
  value: {
    color: Colors.ink,
    fontSize: 12.5,
    fontWeight: "700",
  },
  missing: {
    flexShrink: 1,
    color: Colors.faint,
    fontSize: 12,
    textAlign: "right",
  },
});
