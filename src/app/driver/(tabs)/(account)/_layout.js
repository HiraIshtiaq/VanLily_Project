import { Stack } from "expo-router";
import { Colors } from "../../../../constants/design";

export const unstable_settings = { anchor: "profile" };

export default function DriverAccountLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    />
  );
}
