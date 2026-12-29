import { FontAwesome } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors, Radius } from "../constants/design";

export default function NoticeCard({ title, text, actionLabel, onPress }) {
  return (
    <View style={styles.card}>
      <FontAwesome name="exclamation-circle" size={17} color={Colors.accent} />
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        {text ? <Text style={styles.text}>{text}</Text> : null}
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          onPress={onPress}
        >
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: 11,
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 13,
    marginBottom: 14,
  },
  body: {
    flex: 1,
  },
  title: {
    color: Colors.ink,
    fontSize: 13.5,
    fontWeight: "700",
  },
  text: {
    color: Colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  button: {
    alignSelf: "flex-start",
    backgroundColor: Colors.accent,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 10,
  },
  buttonText: {
    color: Colors.surface,
    fontSize: 12.5,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.85,
  },
});
