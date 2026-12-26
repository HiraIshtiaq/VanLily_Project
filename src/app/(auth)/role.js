import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import { useContext } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthContext } from "../../context/AuthContext";
import { Colors, Radius, Shadows } from "../../constants/design";

export default function Role() {
  const { setRole } = useContext(AuthContext);
  const insets = useSafeAreaInsets();

  const selectRole = async (selectedRole) => {
    try {
      await setRole(selectedRole);

      const destination = selectedRole === "Parent" ? "/parent" : "/driver";

      router.dismissAll();
      router.replace(destination);
    } catch (error) {
      Alert.alert("Error", "Unable to select your role. Please try again.");
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24 }]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: 26,
    justifyContent: "center",
    paddingBottom: 40,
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
