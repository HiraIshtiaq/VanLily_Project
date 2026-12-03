import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import { useContext, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import Input from "../../components/Input";
import { AuthContext } from "../../context/AuthContext";

export default function SignIn() {
  const { signIn } = useContext(AuthContext);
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

      const loggedInUser = await signIn(
        data.email.trim().toLowerCase(),
        data.password,
      );

      if (loggedInUser.role === "Parent") {
        router.replace("/parent");
      } else if (loggedInUser.role === "Driver") {
        router.replace("/driver");
      } else {
        router.replace("/(auth)/role");
      }
    } catch (error) {
      Alert.alert("Login Failed", error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.logo}>VanLily</Text>
        <Text style={styles.heading}>Welcome Back!</Text>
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
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
            >
              <FontAwesome
                name={showPassword ? "eye-slash" : "eye"}
                size={18}
                color="#79695B"
              />
            </Pressable>
          </View>
        )}
      />

      <Pressable
        style={[styles.button, loading && styles.disabledButton]}
        onPress={handleSubmit(onSubmit)}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "Signing in..." : "Sign In"}
        </Text>
      </Pressable>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Don't have an account? </Text>
        <Pressable onPress={() => router.push("/(auth)/signup")}>
          <Text style={styles.link}>Create Account</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F6F0E6",
    paddingHorizontal: 25,
    paddingTop: 90,
  },
  header: {
    marginBottom: 35,
  },
  logo: {
    fontSize: 17,
    fontWeight: "700",
    color: "#74836A",
    marginBottom: 28,
  },
  heading: {
    fontSize: 29,
    fontWeight: "700",
    color: "#493B32",
    marginBottom: 9,
  },
  subtitle: {
    fontSize: 14,
    color: "#79695B",
  },
  eyeButton: {
    position: "absolute",
    right: 15,
    top: 42,
    padding: 5,
  },
  button: {
    backgroundColor: "#74836A",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 15,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 25,
  },
  footerText: {
    color: "#79695B",
    fontSize: 13,
  },
  link: {
    color: "#74836A",
    fontWeight: "700",
    fontSize: 13,
  },
});
