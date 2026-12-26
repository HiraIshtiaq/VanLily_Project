import { Pressable, StyleSheet, Text } from "react-native";
import { Colors, Radius } from "../constants/design";

/**
 * VanLily button.
 * variant: "primary" | "dark" | "outline" | "danger" | "subtle"
 */
export default function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled = false,
  style,
  textStyle,
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      {icon ? (
        <Text style={styles.iconWrap}>{icon}</Text>
      ) : null}
      <Text style={[styles.label, styles[`${variant}Text`], textStyle]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: Radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    paddingHorizontal: 18,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },

  primary: {
    backgroundColor: Colors.primary,
  },
  dark: {
    backgroundColor: Colors.ink,
  },
  outline: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  danger: {
    backgroundColor: Colors.danger,
  },
  subtle: {
    backgroundColor: Colors.primarySoft,
  },

  label: {
    fontSize: 15,
    fontWeight: "700",
  },
  primaryText: {
    color: Colors.surface,
  },
  darkText: {
    color: Colors.surface,
  },
  outlineText: {
    color: Colors.ink,
  },
  dangerText: {
    color: Colors.surface,
  },
  subtleText: {
    color: Colors.ink,
  },
  iconWrap: {
    fontSize: 15,
  },
});
