import { Redirect } from "expo-router";
import { useContext } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import EmptyState from "../components/EmptyState";
import { Colors } from "../constants/design";
import { AuthContext } from "../context/AuthContext";

export default function Index() {
  const { user, checking, loadFailed, reload } = useContext(AuthContext);

  if (checking) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={Colors.primaryDark} />
      </View>
    );
  }

  if (user?.role === "Parent") return <Redirect href="/parent" />;
  if (user?.role === "Driver") return <Redirect href="/driver" />;
  if (user) return <Redirect href="/(auth)/role" />;

  if (loadFailed) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="wifi"
          iconColor={Colors.muted}
          title="Could not load your account"
          message="Check your internet connection and try again."
          actionLabel="Try Again"
          onAction={reload}
        />
      </View>
    );
  }

  return <Redirect href="/(auth)" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: Colors.background,
    paddingHorizontal: 20,
  },
});
