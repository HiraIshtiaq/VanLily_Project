import { forwardRef } from "react";
import { StyleSheet, Text, View } from "react-native";

// Web/SSR stub for react-native-maps. Map screens are native-only;
// on web we render a placeholder so server export and web builds
// don't crash on missing native codegen APIs.
const VanMap = forwardRef(function VanMap({ children, style }, ref) {
  return (
    <View ref={ref} style={[styles.container, style]}>
      <Text style={styles.text}>Map is available in the mobile app.</Text>
      {children}
    </View>
  );
});

export function Marker() {
  return null;
}

export function UrlTile() {
  return null;
}

export default VanMap;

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
