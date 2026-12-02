import { StyleSheet, Text, View } from "react-native";

export default function DriverHome() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Driver Dashboard</Text>
      <Text style={styles.subtitle}>Welcome to VanLily!</Text>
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
});
