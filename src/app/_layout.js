import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useContext } from "react";
import { Colors } from "../constants/design";
import { AuthContext, AuthProvider } from "../context/AuthContext";
import { DriverProvider } from "../context/DriverContext";
import { FeeProvider } from "../context/FeeContext";
import { LocationProvider } from "../context/LocationContext";
import { NotificationsProvider } from "../context/Notifications";
import { ParentProvider } from "../context/ParentContext";
import { TransportProvider } from "../context/TransportContext";

export const unstable_settings = { anchor: "index" };

function RootNavigator() {
  const { user } = useContext(AuthContext);
  const role = user?.role;
  const home =
    role === "Parent" ? "parent" : role === "Driver" ? "driver" : "(auth)";

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Protected guard={!role} redirectTo={home}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={role === "Parent"} redirectTo={home}>
        <Stack.Screen name="parent" />
      </Stack.Protected>
      <Stack.Protected guard={role === "Driver"} redirectTo={home}>
        <Stack.Screen name="driver" />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(role)} redirectTo={home}>
        <Stack.Screen name="location-picker" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <NotificationsProvider>
        <ParentProvider>
          <DriverProvider>
            <LocationProvider>
              <TransportProvider>
                <FeeProvider>
                  <StatusBar style="dark" />
                  <RootNavigator />
                </FeeProvider>
              </TransportProvider>
            </LocationProvider>
          </DriverProvider>
        </ParentProvider>
      </NotificationsProvider>
    </AuthProvider>
  );
}
