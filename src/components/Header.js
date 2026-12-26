import { FontAwesome } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, Typography } from "../constants/design";

/**
 * Consistent screen header.
 * - onBack: shows a circular back button on the left
 * - title / subtitle: left-aligned heading block
 * - right: optional node rendered on the right edge
 */
export default function Header({ title, subtitle, onBack, right, style }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 10 },
        style,
      ]}
    >
      {onBack ? (
        <Pressable
          onPress={onBack}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.pressed,
          ]}
          hitSlop={8}
        >
          <FontAwesome name="angle-left" size={20} color={Colors.ink} />
        </Pressable>
      ) : (
        <View style={styles.backSpacer} />
      )}

      <View style={styles.titleWrap}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      <View style={styles.rightWrap}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 14,
    minHeight: 52,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
  },
  pressed: {
    opacity: 0.7,
  },
  backSpacer: {
    width: 0,
  },
  titleWrap: {
    flex: 1,
    marginLeft: 4,
  },
  title: {
    ...Typography.title,
    fontSize: 21,
  },
  subtitle: {
    ...Typography.caption,
    marginTop: 3,
  },
  rightWrap: {
    minWidth: 38,
    alignItems: "flex-end",
    justifyContent: "center",
  },
});
