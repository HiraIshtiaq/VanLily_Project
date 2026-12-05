import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function DriverHome() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Driver Dashboard</Text>
      <Text style={styles.subtitle}>Welcome to VanLily!</Text>

      <Pressable
        style={styles.requestButton}
        onPress={() => router.push("/driver/requests")}
      >
        <FontAwesome name="users" size={17} color="#FFFFFF" />
        <Text style={styles.requestButtonText}>Student Requests</Text>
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
    alignItems: "center",
  },
  title: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#493B32",
  },
  subtitle: {
    fontSize: 15,
    color: "#79695B",
    marginTop: 10,
  },
  requestButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#74836A",
    padding: 14,
    borderRadius: 10,
    marginTop: 15,
  },
  requestButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
});
