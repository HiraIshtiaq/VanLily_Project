import { Stack } from "expo-router";
import { ParentProvider } from "../../context/ParentContext";

export default function ParentLayout() {
  return (
    <ParentProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </ParentProvider>
  );
}
