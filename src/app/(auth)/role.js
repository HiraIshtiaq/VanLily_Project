import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import { useContext } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { AuthContext } from "../../context/AuthContext";

export default function Role() {
  const { setRole } = useContext(AuthContext);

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
    <View style={styles.container}>
      <Text style={styles.title}>VanLily</Text>
      <Text style={styles.subtitle}>School Van Tracking & Management</Text>
      <Text style={styles.heading}>Choose Your Role</Text>

      <Pressable style={styles.card} onPress={() => selectRole("Parent")}>
        <FontAwesome name="users" size={35} color="#74836A" />
        <Text style={styles.cardTitle}>I am a Parent</Text>
        <Text style={styles.description}>Track your child and manage fees</Text>
      </Pressable>

      <Pressable style={styles.card} onPress={() => selectRole("Driver")}>
        <FontAwesome name="bus" size={35} color="#74836A" />
        <Text style={styles.cardTitle}>I am a Driver</Text>
        <Text style={styles.description}>
          Manage students and update status
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F0E6",
    padding: 25,
    justifyContent: "center",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#493B32",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "#79695B",
    textAlign: "center",
    marginTop: 5,
    marginBottom: 45,
  },
  heading: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#493B32",
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 25,
    borderRadius: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    alignItems: "center",
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#493B32",
    marginTop: 15,
  },
  description: {
    fontSize: 14,
    color: "#79695B",
    marginTop: 7,
  },
});
