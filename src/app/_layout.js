import { Stack } from "expo-router";
import { AuthProvider } from "../context/AuthContext";
import { DriverProvider } from "../context/DriverContext";
import { FeeProvider } from "../context/FeeContext";
import { NotificationsProvider } from "../context/Notifications";
import { ParentProvider } from "../context/ParentContext";
import { TransportProvider } from "../context/TransportContext";

export default function RootLayout() {
  return (
    <AuthProvider>
      <NotificationsProvider>
        <ParentProvider>
          <DriverProvider>
            <TransportProvider>
              <FeeProvider>
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="index" />
                  <Stack.Screen name="(auth)" />
                  <Stack.Screen name="parent" />
                  <Stack.Screen name="driver" />
                </Stack>
              </FeeProvider>
            </TransportProvider>
          </DriverProvider>
        </ParentProvider>
      </NotificationsProvider>
    </AuthProvider>
  );
}
