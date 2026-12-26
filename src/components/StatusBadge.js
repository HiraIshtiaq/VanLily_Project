import { StyleSheet, Text, View } from "react-native";
import { Colors, Radius, Typography } from "../constants/design";

/**
 * Status pill. Pass a `color` matching the status meaning
 * (primary = ok, accent = pending, danger = bad, muted = neutral).
 */
export default function StatusBadge({ label, color = Colors.primary, style }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }, style]}>
      <Text style={styles.text} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: Radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
    alignSelf: "flex-start",
  },
  text: {
    ...Typography.tiny,
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
});
