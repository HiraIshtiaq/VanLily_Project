import { router, useSegments } from "expo-router";
import * as Notifications from "expo-notifications";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState, Platform } from "react-native";
import {
  hasPushToken,
  registerForPushNotificationsAsync,
  showLocalFallback,
} from "../lib/pushNotifications";
import { homeRoute, notificationRoute } from "../lib/notificationRoutes";
import { supabase } from "../lib/supabase";
import { AuthContext } from "./AuthContext";

export const NotificationsContext = createContext(null);

const POLL_INTERVAL_MS = 30 * 1000;

function mapNotification(row) {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    type: row.type,
    recipientRole: row.recipient_role,
    recipientId: row.recipient_id,
    recipientEmail: "",
    recipientPhone: "",
    relatedId: row.related_id,
    createdAt: row.created_at,
    isRead: row.is_read,
  };
}

async function resolveDriverProfileId(phone) {
  if (!phone) return null;

  const { data } = await supabase
    .from("drivers")
    .select("user_id")
    .eq("phone", phone)
    .maybeSingle();

  return data?.user_id || null;
}

export function NotificationsProvider({ children }) {
  const { user, checking } = useContext(AuthContext);
  const [tappedPush, setTappedPush] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const userRef = useRef(user);
  const seenRef = useRef({ userId: null, ids: null });

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const userId = user?.id;
  const refresh = useCallback(async () => {
    if (!userId) {
      setNotifications([]);
      return;
    }

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Could not load notifications:", error.message);
      return;
    }

    if (userRef.current?.id !== userId) return;

    const rows = data || [];
    const known =
      seenRef.current.userId === userId ? seenRef.current.ids : null;
    seenRef.current = {
      userId: userId,
      ids: new Set(rows.map((row) => row.id)),
    };

    if (known) {
      rows
        .filter((row) => !known.has(row.id) && !row.is_read)
        .forEach(showLocalFallback);
    }

    setNotifications(rows.map(mapNotification));
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();

    const timer = setInterval(() => {
      if (AppState.currentState === "active") refresh();
    }, POLL_INTERVAL_MS);
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });

    return () => {
      clearInterval(timer);
      appState.remove();
    };
  }, [refresh]);

  useEffect(() => {
    if (!userId) return;
    registerForPushNotificationsAsync(userId);

    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active" && !hasPushToken()) {
        registerForPushNotificationsAsync(userId, { prompt: false });
      }
    });
    return () => appState.remove();
  }, [userId]);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const subscription = Notifications.addNotificationReceivedListener(() => {
      refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  useEffect(() => {
    function openFromResponse(response) {
      const data = response?.notification?.request?.content?.data;
      if (data) setTappedPush(data);
    }

    const subscription =
      Notifications.addNotificationResponseReceivedListener(openFromResponse);

    Notifications.getLastNotificationResponseAsync()
      .then(openFromResponse)
      .catch(() => {});

    return () => subscription.remove();
  }, []);

  const role = user?.role;
  const segments = useSegments();
  const pastLogin = segments.length > 0 && segments[0] !== "(auth)";
  useEffect(() => {
    if (!tappedPush || checking) return;
    if (role && !pastLogin) return;

    if (role) {
      const meantFor = tappedPush.role;
      if (!meantFor || meantFor === role.toLowerCase()) {
        const home = homeRoute(role);
        router.dismissTo(home);
        router.push(
          notificationRoute(tappedPush, role) || `${home}/notification`,
          { withAnchor: true },
        );
      }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTappedPush(null);
    if (Platform.OS !== "web") Notifications.clearLastNotificationResponse();
  }, [tappedPush, checking, role, pastLogin]);

  const insertNotification = useCallback(async (row) => {
    const { error } = await supabase.from("notifications").insert(row);

    if (error) {
      console.warn("Could not save notification:", error.message);
      return false;
    }

    return true;
  }, []);

  const addNotification = useCallback(
    async (notification) => {
      const recipientRole = notification.recipientRole || "parent";

      let recipientId = null;

      if (recipientRole === "driver" && notification.recipientPhone) {
        recipientId = await resolveDriverProfileId(
          notification.recipientPhone,
        );
      }

      if (!recipientId) {
        console.warn("Notification not sent: recipient not found.");
        return false;
      }

      const saved = await insertNotification({
        recipient_id: recipientId,
        recipient_role: recipientRole,
        title: notification.title,
        message: notification.message,
        type: notification.type || "general",
        related_id: notification.relatedId || "",
        is_read: false,
      });

      if (saved) await refresh();
      return Boolean(saved);
    },
    [insertNotification, refresh],
  );

  const notifyStudentsParents = useCallback(
    async (students, notification) => {
      const parentIds = new Set();

      students.forEach((student) => {
        if (student?.parentId) {
          parentIds.add(student.parentId);
        }
      });

      let sent = 0;

      for (const parentId of parentIds) {
        if (
          await insertNotification({
            recipient_id: parentId,
            recipient_role: "parent",
            title: notification.title,
            message: notification.message,
            type: notification.type || "general",
            related_id: notification.relatedId || "",
            is_read: false,
          })
        ) {
          sent += 1;
        }
      }

      if (sent > 0) await refresh();
      return sent;
    },
    [insertNotification, refresh],
  );

  const getUserNotifications = useCallback(
    (role) =>
      notifications.filter(
        (notification) => notification.recipientRole === role,
      ),
    [notifications],
  );

  const markAsRead = useCallback(async (id) => {
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? { ...notification, isRead: true }
          : notification,
      ),
    );

    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);
  }, []);

  const markAllAsRead = useCallback(
    async (role) => {
      const unreadIds = notifications
        .filter(
          (notification) =>
            notification.recipientRole === role && !notification.isRead,
        )
        .map((notification) => notification.id);

      if (unreadIds.length === 0) return;

      setNotifications((previous) =>
        previous.map((notification) =>
          unreadIds.includes(notification.id)
            ? { ...notification, isRead: true }
            : notification,
        ),
      );

      await supabase
        .from("notifications")
        .update({ is_read: true })
        .in("id", unreadIds);
    },
    [notifications],
  );

  const value = useMemo(
    () => ({
      notifications,
      addNotification,
      notifyStudentsParents,
      getUserNotifications,
      markAsRead,
      markAllAsRead,
      refresh,
    }),
    [
      notifications,
      addNotification,
      notifyStudentsParents,
      getUserNotifications,
      markAsRead,
      markAllAsRead,
      refresh,
    ],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}
