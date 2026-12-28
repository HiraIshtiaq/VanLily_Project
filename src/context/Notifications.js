import { router } from "expo-router";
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
import {
  registerForPushNotificationsAsync,
  unregisterPushToken,
} from "../lib/pushNotifications";
import { supabase } from "../lib/supabase";
import { AuthContext } from "./AuthContext";

export const NotificationsContext = createContext(null);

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

// Maps a tapped push's data payload to an in-app route. Falls back
// to the role's notification centre when nothing specific matches.
function routeForPush(data, role) {
  const isParent = role === "Parent";
  const base = isParent ? "/parent" : "/driver";
  const relatedId = data?.relatedId || "";

  if (data?.type === "journey" && relatedId) {
    return isParent
      ? `/parent/child/${relatedId}`
      : `/driver/student/${relatedId}`;
  }

  if (data?.type === "absence" || data?.type === "school") {
    return `${base}/(tabs)/notification`;
  }

  if (
    data?.type === "transport" ||
    data?.type === "request" ||
    data?.type === "driver_change"
  ) {
    return isParent ? "/parent/requests" : "/driver/requests";
  }

  return `${base}/(tabs)/notification`;
}

export function NotificationsProvider({ children }) {
  const { user } = useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setNotifications([]);
      return;
    }

    // RLS returns only notifications this user may see:
    // their own + parent-role broadcasts.
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Could not load notifications:", error.message);
      setNotifications([]);
      return;
    }

    setNotifications((data || []).map(mapNotification));
  }, [user?.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  // Register the Expo push token whenever a user signs in, and remove
  // it on sign-out / account switch so pushes never reach the wrong
  // account on a shared device.
  useEffect(() => {
    if (user?.id) {
      registerForPushNotificationsAsync(user.id);
    } else {
      unregisterPushToken();
    }
  }, [user?.id]);

  // Tap handling: warm (listener) and cold-start (last response)
  // notification taps both route to the relevant screen.
  useEffect(() => {
    function openFromResponse(response) {
      const data = response?.notification?.request?.content?.data;
      if (!data) return;
      router.push(routeForPush(data, userRef.current?.role));
    }

    const subscription =
      Notifications.addNotificationResponseReceivedListener(openFromResponse);

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) openFromResponse(response);
      })
      .catch(() => {});

    return () => subscription.remove();
  }, []);

  // NOTE: we intentionally do NOT use .select() here. PostgREST applies
  // the SELECT policy to RETURNING rows, and a notification is always
  // addressed to somebody else — the sender can never read it back, so
  // the insert would be rejected with an RLS error. A plain insert only
  // needs the INSERT policy (authenticated users may create).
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
    },
    [insertNotification, refresh],
  );

  /**
   * Sends a notification to the parents of the given students.
   * Students carry `parentId` (the children.parent_id column), so each
   * parent gets their own notification row. If no student has a linked
   * parent, the notification is broadcast to every parent.
   * Returns the number of notifications created.
   */
  const notifyStudentsParents = useCallback(
    async (students, notification) => {
      const parentIds = new Set();

      students.forEach((student) => {
        if (student?.parentId) {
          parentIds.add(student.parentId);
        }
      });

      let sent = 0;

      if (parentIds.size === 0) {
        if (
          await insertNotification({
            recipient_id: null,
            recipient_role: "parent",
            title: notification.title,
            message: notification.message,
            type: notification.type || "general",
            related_id: notification.relatedId || "",
            is_read: false,
          })
        ) {
          sent = 1;
        }
      } else {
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

  const getUnreadCount = useCallback(
    (role) =>
      notifications.filter(
        (notification) =>
          notification.recipientRole === role && !notification.isRead,
      ).length,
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
      getUnreadCount,
      refresh,
    }),
    [
      notifications,
      addNotification,
      notifyStudentsParents,
      getUserNotifications,
      markAsRead,
      markAllAsRead,
      getUnreadCount,
      refresh,
    ],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}
