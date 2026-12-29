import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../constants/design";

const BAR_HEIGHT = 62;

export function useTabBarOptions() {
  const { bottom } = useSafeAreaInsets();

  return {
    headerShown: false,
    tabBarHideOnKeyboard: true,
    tabBarActiveTintColor: Colors.primaryDark,
    tabBarInactiveTintColor: Colors.faint,
    tabBarAllowFontScaling: false,
    tabBarLabelStyle: {
      fontSize: 11,
      fontWeight: "600",
    },
    tabBarStyle: {
      backgroundColor: Colors.surface,
      borderTopColor: Colors.border,
      borderTopWidth: 1,
      height: BAR_HEIGHT + bottom,
      paddingBottom: 4 + bottom,
      paddingTop: 4,
    },
  };
}
