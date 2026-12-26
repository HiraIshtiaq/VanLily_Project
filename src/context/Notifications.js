import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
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

export function NotificationsProvider({ children }) {
  const { user } = useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);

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

  const insertNotification = useCallback(async (row) => {
    const { data, error } = await supabase
      .from("notifications")
      .insert(row)
      .select()
      .single();

    if (error) {
      console.warn("Could not save notification:", error.message);
      return null;
    }

    const mapped = mapNotification(data);
    setNotifications((previous) => [mapped, ...previous]);
    return mapped;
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

      await insertNotification({
        recipient_id: recipientId,
        recipient_role: recipientRole,
        title: notification.title,
        message: notification.message,
        type: notification.type || "general",
        related_id: notification.relatedId || "",
        is_read: false,
      });
    },
    [insertNotification],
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

      if (parentIds.size === 0) {
        await insertNotification({
          recipient_id: null,
          recipient_role: "parent",
          title: notification.title,
          message: notification.message,
          type: notification.type || "general",
          related_id: notification.relatedId || "",
          is_read: false,
        });
        return 1;
      }

      for (const parentId of parentIds) {
        await insertNotification({
          recipient_id: parentId,
          recipient_role: "parent",
          title: notification.title,
          message: notification.message,
          type: notification.type || "general",
          related_id: notification.relatedId || "",
          is_read: false,
        });
      }

      return parentIds.size;
    },
    [insertNotification],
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
