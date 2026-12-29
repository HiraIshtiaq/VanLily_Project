import { Stack } from "expo-router";
import { Colors } from "../../../../constants/design";

export const unstable_settings = { anchor: "index" };

export default function ParentHomeLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    />
  );
}
