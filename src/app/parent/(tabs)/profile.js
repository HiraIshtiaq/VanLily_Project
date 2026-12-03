import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import { useContext, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { AuthContext } from "../../../context/AuthContext";

export default function Profile() {
  const { user, signOut } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    try {
      setLoading(true);
      await signOut();
      router.replace("/(auth)");
    } catch (error) {
      Alert.alert("Error", "Unable to logout. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>My Profile</Text>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <FontAwesome name="user" size={38} color="#74836A" />
        </View>

        <Text style={styles.name}>{user?.name || "Parent"}</Text>
        <Text style={styles.role}>VanLily Parent</Text>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <FontAwesome name="envelope" size={18} color="#74836A" />
          <View style={styles.infoText}>
            <Text style={styles.label}>Email Address</Text>
            <Text style={styles.value}>{user?.email || "Not available"}</Text>
          </View>
        </View>

        <View style={styles.separator} />

        <View style={styles.infoRow}>
          <FontAwesome name="phone" size={20} color="#74836A" />
          <View style={styles.infoText}>
            <Text style={styles.label}>Phone Number</Text>
            <Text style={styles.value}>{user?.phone || "Not available"}</Text>
          </View>
        </View>
      </View>

      <Pressable
        style={[styles.logoutButton, loading && styles.disabledButton]}
        onPress={handleLogout}
        disabled={loading}
      >
        <FontAwesome name="sign-out" size={18} color="#FFFFFF" />
        <Text style={styles.logoutText}>
          {loading ? "Logging out..." : "Logout"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F0E6",
    padding: 22,
    paddingTop: 65,
  },
  heading: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#493B32",
    marginBottom: 25,
  },
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 25,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8D9C5",
  },
  avatar: {
    width: 85,
    height: 85,
    borderRadius: 45,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  name: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#493B32",
  },
  role: {
    fontSize: 14,
    color: "#79695B",
    marginTop: 5,
  },
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 20,
    marginTop: 22,
    borderWidth: 1,
    borderColor: "#E8D9C5",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    paddingVertical: 10,
  },
  infoText: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: "#79695B",
    marginBottom: 5,
  },
  value: {
    fontSize: 14,
    color: "#493B32",
    fontWeight: "600",
  },
  separator: {
    height: 1,
    backgroundColor: "#E8D9C5",
    marginVertical: 8,
  },
  logoutButton: {
    backgroundColor: "#A64B43",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 30,
  },
  disabledButton: {
    opacity: 0.6,
  },
  logoutText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
