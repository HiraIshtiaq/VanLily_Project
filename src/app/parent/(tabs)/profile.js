import { FontAwesome } from "@expo/vector-icons";
import { useContext, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import KeyboardScrollView from "../../../components/KeyboardScrollView";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthContext } from "../../../context/AuthContext";
import IdentityCard from "../../../components/IdentityCard";
import { Colors, Radius, Shadows } from "../../../constants/design";

export default function Profile() {
  const { user, signOut } = useContext(AuthContext);
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    try {
      setLoading(true);
      await signOut();
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
    >
      <Text style={styles.heading}>My Profile</Text>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <FontAwesome name="user" size={34} color={Colors.primaryDark} />
        </View>

        <Text style={styles.name}>{user?.name || "Parent"}</Text>
        <View style={styles.rolePill}>
          <Text style={styles.role}>VanLily Parent</Text>
        </View>
      </View>

      <Text style={styles.sectionLabel}>Account Details</Text>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="envelope" size={16} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.label}>Email Address</Text>
            <Text style={styles.value}>{user?.email || "Not available"}</Text>
          </View>
        </View>

        <View style={styles.separator} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="phone" size={16} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.label}>Phone Number</Text>
            <Text style={styles.value}>{user?.phone || "Not available"}</Text>
          </View>
        </View>
      </View>

      <IdentityCard />

      <Pressable
        style={({ pressed }) => [
          styles.logoutButton,
          loading && styles.disabledButton,
          pressed && styles.pressed,
        ]}
        onPress={handleLogout}
        disabled={loading}
      >
        <FontAwesome name="sign-out" size={17} color={Colors.danger} />
        <Text style={styles.logoutText}>
          {loading ? "Logging out..." : "Logout"}
        </Text>
      </Pressable>

      <View style={styles.bottomSpace} />
    </KeyboardScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 22,
    paddingBottom: 30,
  },
  heading: {
    fontSize: 27,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.3,
    marginBottom: 24,
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingVertical: 30,
    paddingHorizontal: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  name: {
    textAlign: "center",
    fontSize: 21,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.2,
  },
  rolePill: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 5,
    marginTop: 10,
  },
  role: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.primaryDark,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.muted,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginTop: 26,
    marginBottom: 12,
    marginLeft: 4,
  },
  infoCard: {
    marginBottom: 20,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  infoText: {
    flex: 1,
  },
  label: {
    fontSize: 11.5,
    color: Colors.muted,
    fontWeight: "600",
    marginBottom: 3,
  },
  value: {
    fontSize: 14.5,
    color: Colors.ink,
    fontWeight: "600",
  },
  separator: {
    height: 1,
    backgroundColor: Colors.borderSoft,
  },
  logoutButton: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.danger,
    borderRadius: Radius.md,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 30,
  },
  pressed: {
    opacity: 0.8,
  },
  disabledButton: {
    opacity: 0.55,
  },
  logoutText: {
    color: Colors.danger,
    fontSize: 15,
    fontWeight: "700",
  },
  bottomSpace: {
    height: 40,
  },
});
