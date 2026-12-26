import { StyleSheet, Text, TextInput, View } from "react-native";
import { Colors, Radius, Typography } from "../constants/design";

export default function Input({
  label,
  placeholder,
  value,
  onChangeText,
  error,
  secureTextEntry,
  keyboardType,
  maxLength,
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        style={[styles.input, error ? styles.inputError : null]}
        placeholder={placeholder}
        placeholderTextColor={Colors.faint}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType || "default"}
        maxLength={maxLength}
        autoCapitalize="none"
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginBottom: 16,
  },

  label: {
    ...Typography.bodyStrong,
    fontSize: 13,
    marginBottom: 8,
    letterSpacing: 0.1,
  },

  input: {
    height: 54,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 16,
    fontSize: 15,
    color: Colors.ink,
  },

  inputError: {
    borderColor: Colors.danger,
  },

  error: {
    color: Colors.danger,
    fontSize: 12,
    marginTop: 6,
    fontWeight: "600",
  },
});
