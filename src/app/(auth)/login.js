import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import { useContext, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Input from "../../components/Input";
import KeyboardScrollView from "../../components/KeyboardScrollView";
import { Colors, Radius, Shadows } from "../../constants/design";
import { AuthContext } from "../../context/AuthContext";

export default function SignIn() {
  const { signIn } = useContext(AuthContext);
  const insets = useSafeAreaInsets();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit } = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
  });
  async function onSubmit(data) {
    try {
      setLoading(true);
      await signIn(data.email.trim().toLowerCase(), data.password);
    } catch (error) {
      Alert.alert("Login Failed", error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardScrollView
      bottomInset
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 28 }]}
    >
      <View style={styles.brandRow}>
        <View style={styles.logo}>
          <FontAwesome name="bus" size={16} color={Colors.surface} />
        </View>
        <Text style={styles.logoText}>VanLily</Text>
      </View>

      <View style={styles.header}>
        <Text style={styles.heading}>Welcome Back</Text>
        <Text style={styles.subtitle}>Sign in to continue your journey.</Text>
      </View>

      <Controller
        control={control}
        name="email"
        rules={{
          required: "Email is required",
          pattern: {
            value: /^\S+@\S+\.\S+$/,
            message: "Enter a valid email address",
          },
        }}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <Input
            label="Email Address"
            placeholder="Enter your email"
            value={value}
            onChangeText={onChange}
            keyboardType="email-address"
            error={error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        rules={{
          required: "Password is required",
          minLength: {
            value: 8,
            message: "Password must be at least 8 characters",
          },
        }}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <View>
            <Input
              label="Password"
              placeholder="Enter your password"
              value={value}
              onChangeText={onChange}
              secureTextEntry={!showPassword}
              error={error?.message}
            />

            <Pressable
              style={({ pressed }) => [
                styles.eyeButton,
                pressed && styles.eyePressed,
              ]}
              onPress={() => setShowPassword(!showPassword)}
              hitSlop={8}
            >
              <FontAwesome
                name={showPassword ? "eye-slash" : "eye"}
                size={17}
                color={Colors.faint}
              />
            </Pressable>
          </View>
        )}
      />

      <Pressable
        style={({ pressed }) => [
          styles.button,
          loading && styles.disabledButton,
          pressed && styles.buttonPressed,
        ]}
        onPress={handleSubmit(onSubmit)}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "Signing in..." : "Sign In"}
        </Text>
        {!loading ? (
          <FontAwesome name="arrow-right" size={15} color={Colors.surface} />
        ) : null}
      </Pressable>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Don’t have an account? </Text>
        <Pressable
          onPress={() => router.navigate("/(auth)/signup")}
          hitSlop={6}
        >
          <Text style={styles.link}>Create Account</Text>
        </Pressable>
      </View>
    </KeyboardScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 26,
    paddingBottom: 34,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 40,
  },
  logo: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: Colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: 0.2,
  },
  header: {
    marginBottom: 30,
  },
  heading: {
    fontSize: 30,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.muted,
    marginTop: 8,
  },
  eyeButton: {
    position: "absolute",
    right: 14,
    top: 40,
    padding: 8,
    zIndex: 1,
  },
  eyePressed: {
    opacity: 0.6,
  },
  button: {
    backgroundColor: Colors.ink,
    height: 56,
    borderRadius: Radius.md,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
    ...Shadows.card,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  disabledButton: {
    opacity: 0.55,
  },
  buttonText: {
    color: Colors.surface,
    fontSize: 16,
    fontWeight: "700",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 28,
  },
  footerText: {
    color: Colors.muted,
    fontSize: 13,
  },
  link: {
    color: Colors.primaryDark,
    fontWeight: "700",
    fontSize: 13,
  },
});
