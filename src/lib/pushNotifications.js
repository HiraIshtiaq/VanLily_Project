import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { supabase } from "./supabase";

const CHANNEL_ID = "default";

const TOKEN_KEY = "vanlily.pushToken";
let currentToken = null;
let rotationSubscription = null;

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
    importance: 6,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#74836A",
  });
}

function resolveProjectId() {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ||
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
    null
  );
}

async function saveToken(token) {
  const { error } = await supabase.rpc("register_device_token", {
    token,
    platform: Platform.OS,
  });

  if (error) {
    console.warn("Could not register push token:", error.message);
    return false;
  }

  currentToken = token;
  await AsyncStorage.setItem(TOKEN_KEY, token).catch(() => {});
  return true;
}

function watchTokenRotation(projectId) {
  rotationSubscription?.remove();
  rotationSubscription = Notifications.addPushTokenListener(
    async (devicePushToken) => {
      try {
        const { data: token } = await Notifications.getExpoPushTokenAsync({
          projectId,
          devicePushToken,
        });
        if (currentToken && token && token !== currentToken) {
          await saveToken(token);
        }
      } catch (error) {
        console.warn("Push token refresh failed:", error?.message || error);
      }
    },
  );
}

export const hasPushToken = () => currentToken !== null;

export async function registerForPushNotificationsAsync(
  userId,
  { prompt = true } = {},
) {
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

  try {
    await ensureAndroidChannel();

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted" && prompt) {
      ({ status } = await Notifications.requestPermissionsAsync());
    }

    if (status !== "granted") {
      console.warn("Notification permission denied.");
      return null;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({
      projectId,
    });
    if (!token || !(await saveToken(token))) return null;

    watchTokenRotation(projectId);
    return token;
  } catch (error) {
    console.warn("Push registration failed:", error?.message || error);
    return null;
  }
}

export async function showLocalFallback(row) {
  if (currentToken || Platform.OS === "web") return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: row.title,
        body: row.message || "",
        data: { type: row.type, relatedId: row.related_id },
      },
      trigger: Platform.OS === "android" ? { channelId: CHANNEL_ID } : null,
    });
  } catch (error) {
    console.warn("Could not show notification:", error?.message || error);
  }
}

export async function unregisterPushToken() {
  rotationSubscription?.remove();
  rotationSubscription = null;

  const token =
    currentToken || (await AsyncStorage.getItem(TOKEN_KEY).catch(() => null));
  currentToken = null;

  if (!token) return;

  try {
    const { error } = await supabase.rpc("unregister_device_token", { token });
    if (error) throw error;
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch (error) {
    console.warn("Could not unregister push token:", error?.message || error);
  }
}
