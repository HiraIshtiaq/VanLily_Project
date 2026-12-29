import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, Radius, Shadows } from "../../constants/design";

export default function Welcome() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 30 },
      ]}
    >

      <View style={styles.brandRow}>
        <View style={styles.logo}>
          <FontAwesome name="bus" size={26} color={Colors.surface} />
        </View>
        <Text style={styles.appName}>VanLily</Text>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroCircleLarge} />
        <View style={styles.heroCircleSmall} />

        <View style={styles.busBadge}>
          <FontAwesome name="bus" size={46} color={Colors.ink} />
        </View>

        <View style={styles.routeDotLeft} />
        <View style={styles.routeDotRight} />
      </View>

      <View style={styles.content}>
        <Text style={styles.tagline}>Every journey, a little safer.</Text>
        <Text style={styles.heading}>Welcome to VanLily</Text>

        <Text style={styles.description}>
          A simple and reliable way to stay connected with your child’s school
          van journey.
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
          onPress={() => router.navigate("/(auth)/login")}
        >
          <Text style={styles.primaryButtonText}>Login</Text>
          <FontAwesome name="arrow-right" size={15} color={Colors.surface} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed && styles.pressed,
          ]}
          onPress={() => router.navigate("/(auth)/signup")}
        >
          <Text style={styles.secondaryButtonText}>Create Account</Text>
        </Pressable>

        <Text style={styles.footer}>Safe rides. Happy families.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  container: {
    flexGrow: 1,
    paddingHorizontal: 26,
    justifyContent: "space-between",
    gap: 24,
  },

  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    alignSelf: "flex-start",
  },

  logo: {
    width: 42,
    height: 42,
    backgroundColor: Colors.ink,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },

  appName: {
    fontSize: 21,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: 0.2,
  },

  hero: {
    height: 210,
    borderRadius: Radius.xl,
    backgroundColor: Colors.primaryTint,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    ...Shadows.card,
  },

  heroCircleLarge: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: Colors.primarySoft,
    top: -70,
    right: -50,
  },

  heroCircleSmall: {
    position: "absolute",
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: Colors.accentSoft,
    bottom: -25,
    left: -20,
  },

  busBadge: {
    width: 110,
    height: 110,
    borderRadius: 32,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
    ...Shadows.raised,
  },

  routeDotLeft: {
    position: "absolute",
    left: 34,
    top: 40,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
  },

  routeDotRight: {
    position: "absolute",
    right: 34,
    bottom: 40,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.accent,
  },

  content: {
    alignItems: "center",
  },

  tagline: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primaryDark,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 8,
  },

  heading: {
    fontSize: 30,
    fontWeight: "800",
    color: Colors.ink,
    textAlign: "center",
    letterSpacing: -0.4,
  },

  description: {
    fontSize: 15,
    color: Colors.muted,
    textAlign: "center",
    lineHeight: 23,
    marginTop: 12,
    marginBottom: 30,
    maxWidth: 300,
  },

  primaryButton: {
    width: "100%",
    height: 56,
    backgroundColor: Colors.ink,
    borderRadius: Radius.md,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    ...Shadows.card,
  },

  pressed: {
    opacity: 0.85,
  },

  primaryButtonText: {
    color: Colors.surface,
    fontSize: 16,
    fontWeight: "700",
  },

  secondaryButton: {
    width: "100%",
    height: 56,
    borderWidth: 1.5,
    borderColor: Colors.ink,
    borderRadius: Radius.md,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 13,
    backgroundColor: Colors.surface,
  },

  secondaryButtonText: {
    color: Colors.ink,
    fontSize: 16,
    fontWeight: "700",
  },

  footer: {
    color: Colors.faint,
    fontSize: 12,
    marginTop: 28,
    letterSpacing: 0.3,
  },
});
