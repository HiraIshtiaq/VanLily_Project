import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StatusBar, StyleSheet, Text, View } from "react-native";

export default function Welcome() {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F6F0E6" />

      <View style={styles.logoContainer}>
        <View style={styles.logo}>
          <FontAwesome name="bus" size={38} color="#FFFFFF" />
        </View>

        <Text style={styles.appName}>VanLily</Text>
        <Text style={styles.tagline}>Every journey, a little safer.</Text>
      </View>

      <View style={styles.illustration}>
        <FontAwesome name="bus" size={105} color="#74836A" />

        <View style={styles.smallCircle}>
          <FontAwesome name="map-marker" size={25} color="#FFFFFF" />
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.heading}>Welcome to VanLily</Text>

        <Text style={styles.description}>
          A simple and reliable way to stay connected with your child's school
          van journey.
        </Text>

        <Pressable
          style={styles.loginButton}
          onPress={() => router.push("/(auth)/login")}
        >
          <Text style={styles.loginText}>Login</Text>
        </Pressable>

        <Pressable
          style={styles.signupButton}
          onPress={() => router.push("/(auth)/signup")}
        >
          <Text style={styles.signupText}>Create Account</Text>
        </Pressable>

        <Text style={styles.footer}>Safe rides. Happy families.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F0E6",
    paddingHorizontal: 25,
    justifyContent: "space-between",
    paddingTop: 65,
    paddingBottom: 30,
  },

  logoContainer: {
    alignItems: "center",
  },

  logo: {
    width: 65,
    height: 65,
    backgroundColor: "#493B32",
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },

  appName: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#493B32",
    marginTop: 12,
  },

  tagline: {
    fontSize: 14,
    color: "#79695B",
    marginTop: 5,
  },

  illustration: {
    height: 190,
    backgroundColor: "#E8D9C5",
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },

  smallCircle: {
    position: "absolute",
    right: 65,
    top: 35,
    width: 43,
    height: 43,
    backgroundColor: "#D9A36A",
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },

  content: {
    alignItems: "center",
  },

  heading: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#493B32",
    textAlign: "center",
  },

  description: {
    fontSize: 15,
    color: "#79695B",
    textAlign: "center",
    lineHeight: 23,
    marginTop: 12,
    marginBottom: 28,
  },

  loginButton: {
    width: "100%",
    height: 54,
    backgroundColor: "#493B32",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  loginText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },

  signupButton: {
    width: "100%",
    height: 54,
    borderWidth: 1.5,
    borderColor: "#493B32",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 13,
  },

  signupText: {
    color: "#493B32",
    fontSize: 16,
    fontWeight: "600",
  },

  footer: {
    color: "#79695B",
    fontSize: 12,
    marginTop: 25,
  },
});
