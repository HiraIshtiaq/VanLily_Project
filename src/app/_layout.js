import { Stack } from "expo-router";
import { AuthProvider } from "../context/AuthContext";
import { TransportProvider } from "../context/TransportContext";

export default function RootLayout() {
  return (
    <AuthProvider>
      <TransportProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="parent" />
          <Stack.Screen name="driver" />
        </Stack>
      </TransportProvider>
    </AuthProvider>
  );
}
