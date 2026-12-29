import { Stack } from "expo-router";
import { useContext } from "react";
import { Colors } from "../../constants/design";
import { AuthContext } from "../../context/AuthContext";

export default function AuthLayout() {
  const { user } = useContext(AuthContext);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Protected guard={!user} redirectTo="role">
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(user)}>
        <Stack.Screen name="role" />
      </Stack.Protected>
    </Stack>
  );
}
