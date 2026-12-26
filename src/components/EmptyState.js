import { FontAwesome } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors, Radius, Typography } from "../constants/design";

/**
 * Friendly empty-state block used across list screens.
 */
export default function EmptyState({
  icon = "inbox",
  iconColor = Colors.primary,
  title,
  message,
  actionLabel,
  onAction,
  style,
}) {
  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconWrap, { backgroundColor: `${iconColor}1A` }]}>
        <FontAwesome name={icon} size={30} color={iconColor} />
      </View>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <View style={styles.actionWrap}>
          <ActionButton label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

function ActionButton({ label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        pressed && styles.actionPressed,
      ]}
    >
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 36,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  title: {
    ...Typography.heading,
    fontSize: 17,
  },
  message: {
    ...Typography.caption,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
  },
  actionWrap: {
    marginTop: 20,
  },
  actionButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 13,
    paddingHorizontal: 26,
  },
  actionPressed: {
    opacity: 0.85,
  },
  actionText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14,
  },
});
