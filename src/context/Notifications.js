import { createContext, useCallback, useMemo, useState } from "react";

export const NotificationsContext = createContext(null);

function normalizeEmail(email) {
  return (email || "").trim().toLowerCase();
}

function normalizePhone(phone) {
  return (phone || "").trim();
}

export function NotificationsProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback((notification) => {
    const recipientEmail = normalizeEmail(notification.recipientEmail);
    const recipientPhone = normalizePhone(notification.recipientPhone);

    const newNotification = {
      id: Date.now().toString() + Math.random().toString(36).slice(2),
      title: notification.title,
      message: notification.message,
      type: notification.type || "general",
      recipientRole: notification.recipientRole,
      recipientEmail,
      recipientPhone,
      relatedId: notification.relatedId || "",
      createdAt: new Date().toISOString(),
      isRead: false,
    };

    setNotifications((previous) => {
      const isDuplicate = previous.some(
        (item) =>
          !item.isRead &&
          item.title === newNotification.title &&
          item.message === newNotification.message &&
          item.type === newNotification.type &&
          item.recipientRole === newNotification.recipientRole &&
          item.recipientEmail === newNotification.recipientEmail &&
          item.recipientPhone === newNotification.recipientPhone &&
          item.relatedId === newNotification.relatedId,
      );

      if (isDuplicate) return previous;

      return [newNotification, ...previous];
    });
  }, []);

  /**
   * Sends a notification to the parents of the given students.
   * Students are linked to parent accounts through `parentEmail` /
   * `parentPhone`. Each unique parent contact receives one notification.
   * If none of the students have a linked parent account, the
   * notification is broadcast to every parent user.
   * Returns the number of notifications created.
   */
  const notifyStudentsParents = useCallback(
    (students, notification) => {
      const contacts = new Map();
      let hasStudents = false;

      students.forEach((student) => {
        if (!student) return;
        hasStudents = true;

        const email = normalizeEmail(student.parentEmail);
        const phone = normalizePhone(student.parentPhone);

        if (!email && !phone) return;

        const key = email || `phone:${phone}`;
        if (!contacts.has(key)) {
          contacts.set(key, { email, phone });
        }
      });

      if (!hasStudents) return 0;

      if (contacts.size === 0) {
        addNotification({
          ...notification,
          recipientRole: "parent",
          recipientEmail: "",
          recipientPhone: "",
        });
        return 1;
      }

      contacts.forEach((contact) => {
        addNotification({
          ...notification,
          recipientRole: "parent",
          recipientEmail: contact.email,
          recipientPhone: contact.phone,
        });
      });

      return contacts.size;
    },
    [addNotification],
  );

  const getUserNotifications = useCallback(
    (role, email, phone) => {
      const normalizedEmail = normalizeEmail(email);
      const normalizedPhone = normalizePhone(phone);

      return notifications.filter((notification) => {
        if (notification.recipientRole !== role) return false;

        if (role === "parent") {
          const emailMatch =
            notification.recipientEmail !== "" &&
            notification.recipientEmail === normalizedEmail;

          const phoneMatch =
            notification.recipientPhone !== "" &&
            notification.recipientPhone === normalizedPhone;

          // Notifications without a specific recipient are broadcast
          // to every parent account.
          const isBroadcast =
            notification.recipientEmail === "" &&
            notification.recipientPhone === "";

          return emailMatch || phoneMatch || isBroadcast;
        }

        if (role === "driver") {
          return (
            notification.recipientPhone !== "" &&
            notification.recipientPhone === normalizedPhone
          );
        }

        return false;
      });
    },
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
      notifyStudentsParents,
      getUserNotifications,
      markAsRead,
      markAllAsRead,
      getUnreadCount,
    }),
    [
      notifications,
      addNotification,
      notifyStudentsParents,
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
