import { StyleSheet, Text, View } from "react-native";

export default function VanMap({ style }) {
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.text}>Map is available in the mobile app.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f3ede2",
  },
  text: {
    color: "#8a8172",
    fontSize: 14,
  },
});
