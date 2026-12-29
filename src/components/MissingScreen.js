import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Colors } from "../constants/design";
import { goBack } from "../lib/goBack";
import EmptyState from "./EmptyState";
import Header from "./Header";

export default function MissingScreen({ title, loading, message }) {
  return (
    <View style={styles.container}>
      <Header title={title} onBack={goBack} />
      <View style={styles.body}>
        {loading ? (
          <ActivityIndicator color={Colors.primaryDark} />
        ) : (
          <EmptyState
            icon="exclamation-circle"
            iconColor={Colors.muted}
            title={message}
            actionLabel="Go Back"
            onAction={goBack}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: 20,
  },
  body: {
    flex: 1,
    justifyContent: "center",
  },
});
