import { createContext, useCallback, useMemo, useState } from "react";

export const NotificationsContext = createContext(null);

export function NotificationsProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback((notification) => {
    const newNotification = {
      id: Date.now().toString() + Math.random().toString(36).slice(2),
      title: notification.title,
      message: notification.message,
      type: notification.type || "general",
      recipientRole: notification.recipientRole,
      recipientEmail: notification.recipientEmail || "",
      recipientPhone: notification.recipientPhone || "",
      relatedId: notification.relatedId || "",
      createdAt: new Date().toISOString(),
      isRead: false,
    };

    setNotifications((previous) => [newNotification, ...previous]);
  }, []);

  const getUserNotifications = useCallback(
    (role, email, phone) =>
      notifications.filter((notification) => {
        if (notification.recipientRole !== role) return false;

        if (role === "parent") {
          return (
            notification.recipientEmail !== "" &&
            notification.recipientEmail === email
          );
        }

        if (role === "driver") {
          return (
            notification.recipientPhone !== "" &&
            notification.recipientPhone === phone
          );
        }

        return false;
      }),
    [notifications],
  );

  const markAsRead = useCallback((id) => {
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? { ...notification, isRead: true }
          : notification,
      ),
    );
  }, []);

  const markAllAsRead = useCallback(
    (role, email, phone) => {
      const userNotifications = getUserNotifications(role, email, phone);
      const userNotificationIds = userNotifications.map(
        (notification) => notification.id,
      );

      setNotifications((previous) =>
        previous.map((notification) =>
          userNotificationIds.includes(notification.id)
            ? { ...notification, isRead: true }
            : notification,
        ),
      );
    },
    [getUserNotifications],
  );

  const getUnreadCount = useCallback(
    (role, email, phone) =>
      getUserNotifications(role, email, phone).filter(
        (notification) => !notification.isRead,
      ).length,
    [getUserNotifications],
  );

  const value = useMemo(
    () => ({
      notifications,
      addNotification,
      getUserNotifications,
      markAsRead,
      markAllAsRead,
      getUnreadCount,
    }),
    [
      notifications,
      addNotification,
      getUserNotifications,
      markAsRead,
      markAllAsRead,
      getUnreadCount,
    ],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}
