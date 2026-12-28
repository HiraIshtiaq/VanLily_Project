import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { supabase } from "./supabase";

const CHANNEL_ID = "default";

// Last token this install registered — kept so logout can unregister
// even after the user object is cleared.
let currentToken = null;

// Foreground behaviour: show the system banner + sound so pushes are
// visible while the app is open (the in-app list updates separately,
// so there is no duplicate *notification row* — just the banner).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "VanLily Alerts",
    // 6 = AndroidImportance.HIGH (enum lives in a types-only module,
    // so the numeric value is used directly).
    importance: 6,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#208AEF",
  });
}

function resolveProjectId() {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ||
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
    null
  );
}

// Request permission, fetch the Expo push token and register it for
// the signed-in user. Returns the token or null when unavailable
// (simulator, denied permission, missing EAS project id).
export async function registerForPushNotificationsAsync(userId) {
  if (!userId) return null;
  if (!Device.isDevice) {
    console.warn("Push notifications require a physical device.");
    return null;
  }

  const projectId = resolveProjectId();
  if (!projectId) {
    console.warn(
      "No EAS projectId configured — run `eas init` or set " +
        "EXPO_PUBLIC_EAS_PROJECT_ID. Push tokens cannot be generated yet.",
    );
    return null;
  }

  await ensureAndroidChannel();

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.warn("Notification permission denied.");
    return null;
  }

  try {
    const token = (
      await Notifications.getExpoPushTokenAsync({ projectId })
    ).data;

    if (!token) return null;

    const { error } = await supabase.rpc("register_device_token", {
      token,
      platform: Platform.OS,
    });

    if (error) {
      console.warn("Could not register push token:", error.message);
      return null;
    }

    currentToken = token;

    // Re-register if Expo rotates the token while the app runs.
    Notifications.addPushTokenListener?.(({ data: newToken }) => {
      if (newToken && newToken !== currentToken) {
        currentToken = newToken;
        supabase.rpc("register_device_token", {
          token: newToken,
          platform: Platform.OS,
        });
      }
    });

    return token;
  } catch (error) {
    console.warn("Push registration failed:", error?.message || error);
    return null;
  }
}

// Remove this install's token from the database (logout, permission
// revoked). The token stays valid on Expo's side; it simply stops
// being associated with the account.
export async function unregisterPushToken() {
  const token = currentToken;
  currentToken = null;

  if (!token) return;

  try {
    // Auth may already be signed out — send with whatever session
    // remains; if it fails the token row expires harmlessly because
    // Expo reports DeviceNotRegistered on next send.
    await supabase.rpc("unregister_device_token", { token });
  } catch (error) {
    console.warn("Could not unregister push token:", error?.message || error);
  }
}
