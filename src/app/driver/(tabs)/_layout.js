import { FontAwesome } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function DriverTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#74836A",
        tabBarInactiveTintColor: "#79695B",
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <FontAwesome name="home" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
