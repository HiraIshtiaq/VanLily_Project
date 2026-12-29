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

export default function Signup() {
  const { signUp } = useContext(AuthContext);
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data) => {
    if (loading) return;
    setLoading(true);
    try {
      const signedIn = await signUp(
        data.name,
        data.email.trim().toLowerCase(),
        data.password,
        data.phone,
      );

      if (!signedIn) {
        Alert.alert(
          "Confirm Your Email",
          "We sent you a confirmation link. Open it, then log in.",
        );
        router.replace("/(auth)/login");
      }
    } catch (error) {
      Alert.alert("Signup Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardScrollView
      bottomInset
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 20 }]}
    >
      <View style={styles.brandRow}>
        <View style={styles.logo}>
          <FontAwesome name="bus" size={16} color={Colors.surface} />
        </View>
        <Text style={styles.logoText}>VanLily</Text>
      </View>

      <Text style={styles.heading}>Create Account</Text>

      <Text style={styles.description}>
        Join VanLily and make every journey safer.
      </Text>

      <View style={styles.form}>
        <Controller
          control={control}
          name="name"
          rules={{
            required: "Full name is required",
            minLength: {
              value: 3,
              message: "Name must contain at least 3 characters",
            },
          }}
          render={({ field: { onChange, value } }) => (
            <Input
              label="Full Name"
              placeholder="Enter your full name"
              value={value}
              onChangeText={onChange}
              error={errors.name?.message}
            />
          )}
        />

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
          name="phone"
          rules={{
            required: "Phone number is required",
            minLength: {
              value: 11,
              message: "Phone number must be exactly 11 digits",
            },
            maxLength: {
              value: 11,
              message: "Phone number must be exactly 11 digits",
            },
            pattern: {
              value: /^03[0-9]{9}$/,
              message: "Enter a valid Pakistani mobile number",
            },
          }}
          render={({ field: { onChange, value } }) => (
            <Input
              label="Phone Number"
              placeholder="03XXXXXXXXX"
              value={value}
              onChangeText={onChange}
              keyboardType="phone-pad"
              maxLength={11}
              error={errors.phone?.message}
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
              message: "Password must contain at least 8 characters",
            },
          }}
          render={({ field: { onChange, value } }) => (
            <View>
              <Input
                label="Password"
                placeholder="Create a password"
                value={value}
                onChangeText={onChange}
                secureTextEntry={!showPassword}
                error={errors.password?.message}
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

        <Controller
          control={control}
          name="confirmPassword"
          rules={{
            required: "Please confirm your password",
            validate: (value) =>
              value === getValues("password") || "Passwords do not match",
          }}
          render={({ field: { onChange, value } }) => (
            <View>
              <Input
                label="Confirm Password"
                placeholder="Re-enter your password"
                value={value}
                onChangeText={onChange}
                secureTextEntry={!showConfirmPassword}
                error={errors.confirmPassword?.message}
              />

              <Pressable
                style={({ pressed }) => [
                  styles.eyeButton,
                  pressed && styles.eyePressed,
                ]}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                hitSlop={8}
              >
                <FontAwesome
                  name={showConfirmPassword ? "eye-slash" : "eye"}
                  size={17}
                  color={Colors.faint}
                />
              </Pressable>
            </View>
          )}
        />

        <Pressable
          style={({ pressed }) => [
            styles.signupButton,
            (pressed || loading) && styles.buttonPressed,
          ]}
          onPress={handleSubmit(onSubmit)}
          disabled={loading}
        >
          <Text style={styles.signupButtonText}>
            {loading ? "Creating account..." : "Create Account"}
          </Text>

          <FontAwesome name="arrow-right" size={16} color={Colors.surface} />
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account?</Text>

        <Pressable onPress={() => router.replace("/(auth)/login")} hitSlop={6}>
          <Text style={styles.loginText}> Login</Text>
        </Pressable>
      </View>
    </KeyboardScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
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
    marginBottom: 34,
  },

  logo: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: Colors.ink,
    justifyContent: "center",
    alignItems: "center",
  },

  logoText: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: 0.2,
  },

  heading: {
    fontSize: 29,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.4,
  },

  description: {
    fontSize: 14,
    color: Colors.muted,
    marginTop: 8,
    marginBottom: 26,
  },

  form: {
    width: "100%",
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

  signupButton: {
    height: 56,
    backgroundColor: Colors.ink,
    borderRadius: Radius.md,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
    ...Shadows.card,
  },

  buttonPressed: {
    opacity: 0.85,
  },

  signupButtonText: {
    fontSize: 16,
    color: Colors.surface,
    fontWeight: "700",
  },

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 30,
  },

  footerText: {
    fontSize: 14,
    color: Colors.muted,
  },

  loginText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.primaryDark,
  },
});
