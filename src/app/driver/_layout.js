import { Stack } from "expo-router";
import { Colors } from "../../constants/design";

export const unstable_settings = { anchor: "(tabs)" };

export default function DriverLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    />
  );
}
