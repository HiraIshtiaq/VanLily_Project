import { FontAwesome } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Colors, Radius } from "../constants/design";
import { getSignedUrl } from "../lib/storage";

const BUCKET = "child-photos";

export default function ChildAvatar({ path, size = 46, iconSize = 20 }) {
  const [signed, setSigned] = useState(null);

  useEffect(() => {
    let active = true;

    if (path) {
      getSignedUrl(BUCKET, path).then((url) => {
        if (active && url) setSigned({ path, url });
      });
    }

    return () => {
      active = false;
    };
  }, [path]);

  const url = signed && signed.path === path ? signed.url : null;
  const dimension = { width: size, height: size, borderRadius: size * 0.33 };

  if (url) {
    return (
      <Image
        source={{ uri: url }}
        style={[styles.image, dimension]}
        accessibilityLabel="Child photo"
      />
    );
  }

  return (
    <View style={[styles.fallback, dimension]}>
      <FontAwesome name="child" size={iconSize} color={Colors.primaryDark} />
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: Colors.primarySoft,
  },
  fallback: {
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.md,
  },
});
