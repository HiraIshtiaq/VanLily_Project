import { FontAwesome } from "@expo/vector-icons";
import { useContext, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { AuthContext } from "../context/AuthContext";
import { isValidCnic, normalizeCnic } from "../lib/storage";
import { Colors, Radius, Shadows } from "../constants/design";

function formatCnicInput(value) {
  const digits = normalizeCnic(value).slice(0, 13);
  // 35202-1234567-1
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

// CNIC number card. The assigned counterpart (driver <-> parent) can
// see this number via the get_peer_cnic RPC; it stays private to
// everyone else. CNIC images are no longer collected.
export default function IdentityCard() {
  const { user, updateIdentity } = useContext(AuthContext);

  const [cnicInput, setCnicInput] = useState("");
  const [prefilledFor, setPrefilledFor] = useState(null);
  const [savingCnic, setSavingCnic] = useState(false);

  // Prefill once the profile finishes loading (render-phase adjust).
  if (user?.cnicNumber && prefilledFor !== user.cnicNumber) {
    setPrefilledFor(user.cnicNumber);
    setCnicInput(formatCnicInput(user.cnicNumber));
  }

  async function saveCnic() {
    const normalized = normalizeCnic(cnicInput);

    if (!isValidCnic(normalized)) {
      Alert.alert(
        "Invalid CNIC",
        "CNIC must be exactly 13 digits (dashes are allowed).",
      );
      return;
    }

    setSavingCnic(true);
    try {
      await updateIdentity({ cnicNumber: normalized });
      Alert.alert("Saved", "Your CNIC number has been updated.");
    } catch {
      Alert.alert("Error", "Could not save CNIC. Try again.");
    } finally {
      setSavingCnic(false);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconWrap}>
          <FontAwesome name="id-card" size={17} color={Colors.primaryDark} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>Identity (CNIC)</Text>
          <Text style={styles.subtitle}>
            Your assigned driver or parent can see this number.
          </Text>
        </View>
      </View>

      <Text style={styles.label}>CNIC Number</Text>
      <TextInput
        style={styles.input}
        placeholder="35202-1234567-1"
        placeholderTextColor={Colors.faint}
        keyboardType="number-pad"
        maxLength={15}
        value={cnicInput}
        onChangeText={(value) => setCnicInput(formatCnicInput(value))}
      />
      <Pressable
        style={({ pressed }) => [
          styles.saveButton,
          (savingCnic || !cnicInput.trim()) && styles.disabled,
          pressed && styles.pressed,
        ]}
        onPress={saveCnic}
        disabled={savingCnic || !cnicInput.trim()}
      >
        {savingCnic ? (
          <ActivityIndicator size="small" color={Colors.surface} />
        ) : (
          <Text style={styles.saveButtonText}>Save CNIC Number</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 19,
    marginBottom: 20,
    ...Shadows.card,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 6,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 16.5,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.1,
  },
  subtitle: {
    color: Colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  label: {
    color: Colors.ink,
    fontSize: 13.5,
    fontWeight: "700",
    marginBottom: 9,
    marginTop: 14,
  },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 14,
    color: Colors.ink,
    fontSize: 14,
  },
  saveButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 13,
    alignItems: "center",
    marginTop: 12,
  },
  disabled: {
    opacity: 0.55,
  },
  saveButtonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14,
  },
  pressed: {
    opacity: 0.85,
  },
});
