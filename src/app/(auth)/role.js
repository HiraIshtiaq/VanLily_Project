import { FontAwesome } from "@expo/vector-icons";
import { useContext, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, Radius, Shadows } from "../../constants/design";
import { AuthContext } from "../../context/AuthContext";

export default function Role() {
  const { setRole, signOut } = useContext(AuthContext);
  const [saving, setSaving] = useState(false);
  const insets = useSafeAreaInsets();

  const selectRole = async (selectedRole) => {
    if (saving) return;
    setSaving(true);
    try {
      await setRole(selectedRole);
    } catch {
      Alert.alert("Error", "Unable to select your role. Please try again.");
      setSaving(false);
    }
  };

  const useAnotherAccount = async () => {
    try {
      await signOut();
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 40 },
      ]}
    >
      <View style={styles.brandRow}>
        <View style={styles.logo}>
          <FontAwesome name="bus" size={16} color={Colors.surface} />
        </View>
        <Text style={styles.logoText}>VanLily</Text>
      </View>

      <Text style={styles.title}>How will you use VanLily?</Text>
      <Text style={styles.subtitle}>
        School Van Tracking &amp; Student Management
      </Text>

      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        onPress={() => selectRole("Parent")}
      >
        <View style={styles.iconWrap}>
          <FontAwesome name="users" size={24} color={Colors.primaryDark} />
        </View>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>I am a Parent</Text>
          <Text style={styles.description}>
            Track your child’s journey and manage fees
          </Text>
        </View>
        <FontAwesome name="angle-right" size={18} color={Colors.faint} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        onPress={() => selectRole("Driver")}
      >
        <View style={[styles.iconWrap, styles.iconWrapAlt]}>
          <FontAwesome name="bus" size={24} color={Colors.accent} />
        </View>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>I am a Driver</Text>
          <Text style={styles.description}>
            Manage students and update trip status
          </Text>
        </View>
        <FontAwesome name="angle-right" size={18} color={Colors.faint} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        onPress={useAnotherAccount}
        hitSlop={8}
      >
        <Text style={styles.signOutText}>Use another account</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 26,
    justifyContent: "center",
  },
  signOut: {
    alignSelf: "center",
    marginTop: 14,
    padding: 8,
  },
  signOutText: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: "700",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    alignSelf: "center",
    marginBottom: 42,
  },
  logo: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: Colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: 0.2,
  },
  title: {
    fontSize: 27,
    fontWeight: "800",
    color: Colors.ink,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.muted,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 34,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    ...Shadows.card,
  },
  pressed: {
    opacity: 0.85,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapAlt: {
    backgroundColor: Colors.accentSoft,
  },
  cardText: {
    flex: 1,
    marginLeft: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.ink,
  },
  description: {
    fontSize: 13,
    color: Colors.muted,
    marginTop: 4,
  },
});
