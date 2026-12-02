import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import { useContext, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Input from "../../components/Input";
import { AuthContext } from "../../context/AuthContext";

export default function Login() {
  const { login } = useContext(AuthContext);

  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = (data) => {
    router.push("/(auth)/role");
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.logoContainer}>
        <View style={styles.logo}>
          <FontAwesome name="bus" size={28} color="#FFFFFF" />
        </View>

        <Text style={styles.appName}>VanLily</Text>
      </View>

      <Text style={styles.heading}>Welcome Back!</Text>

      <Text style={styles.description}>
        Login to continue your journey with VanLily.
      </Text>

      <View style={styles.form}>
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
          render={({ field: { onChange, value } }) => (
            <Input
              label="Email Address"
              placeholder="Enter your email"
              value={value}
              onChangeText={onChange}
              keyboardType="email-address"
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          rules={{
            required: "Password is required",
            minLength: {
              value: 6,
              message: "Password must be at least 6 characters",
            },
          }}
          render={({ field: { onChange, value } }) => (
            <View>
              <Input
                label="Password"
                placeholder="Enter your password"
                value={value}
                onChangeText={onChange}
                secureTextEntry={!showPassword}
                error={errors.password?.message}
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

        <Pressable style={styles.loginButton} onPress={handleSubmit(onSubmit)}>
          <Text style={styles.loginButtonText}>Login</Text>
          <FontAwesome name="arrow-right" size={16} color="#FFFFFF" />
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Don't have an account?</Text>

        <Pressable onPress={() => router.push("/(auth)/signup")}>
          <Text style={styles.signupText}> Create Account</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F0E6",
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: 25,
    paddingTop: 65,
    paddingBottom: 35,
  },

  logoContainer: {
    alignItems: "center",
    marginBottom: 45,
  },

  logo: {
    width: 58,
    height: 58,
    backgroundColor: "#493B32",
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
  },

  appName: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#493B32",
    marginTop: 10,
  },

  heading: {
    fontSize: 29,
    fontWeight: "bold",
    color: "#493B32",
  },

  description: {
    fontSize: 15,
    color: "#79695B",
    marginTop: 9,
    marginBottom: 35,
  },

  form: {
    width: "100%",
  },

  eyeButton: {
    position: "absolute",
    right: 16,
    top: 43,
    padding: 8,
  },

  loginButton: {
    height: 54,
    backgroundColor: "#493B32",
    borderRadius: 13,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
  },

  loginButtonText: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "600",
  },

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 35,
  },

  footerText: {
    fontSize: 14,
    color: "#79695B",
  },

  signupText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#493B32",
  },
});
