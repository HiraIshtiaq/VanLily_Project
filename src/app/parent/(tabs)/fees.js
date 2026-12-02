import { StyleSheet, Text, View } from "react-native";

export default function Fees() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fee Management</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F0E6",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    color: "#493B32",
    fontWeight: "bold",
  },
});
