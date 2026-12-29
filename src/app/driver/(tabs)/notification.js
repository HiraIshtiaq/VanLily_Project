import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import { useContext } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, Radius, Shadows } from "../../../constants/design";
import { AuthContext } from "../../../context/AuthContext";
import { useNotifications } from "../../../hooks/useNotifications";
import { notificationRoute } from "../../../lib/notificationRoutes";

export default function DriverNotifications() {
  const { user } = useContext(AuthContext);
  const insets = useSafeAreaInsets();

  const { getUserNotifications, markAsRead, markAllAsRead } =
    useNotifications();

  const notifications = getUserNotifications(
    "driver",
    user?.email,
    user?.phone,
  );

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length;

  function openNotification(notification) {
    markAsRead(notification.id);
    const route = notificationRoute(notification, "Driver");
    if (route) router.navigate(route);
  }

  function getIcon(type) {
    if (type === "absence") return "calendar-times-o";
    if (type === "service") return "bus";
    return "bell";
  }

  function getIconBg(type) {
    if (type === "absence") return Colors.dangerSoft;
    if (type === "service") return Colors.accentSoft;
    return Colors.primarySoft;
  }

  function formatTime(date) {
    const notificationDate = new Date(date);

    return notificationDate.toLocaleString([], {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.heading}>Notifications</Text>
          <Text style={styles.subtitle}>
            Stay updated with your student requests and activities.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <FontAwesome name="bell" size={20} color={Colors.primaryDark} />
        </View>
      </View>

      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryTitle}>Your Notifications</Text>
          <Text style={styles.summarySubtitle}>
            {notifications.length} total notifications
          </Text>
        </View>

        <View
          style={[
            styles.countBadge,
            unreadCount > 0 && styles.countBadgeActive,
          ]}
        >
          <Text
            style={[
              styles.countText,
              unreadCount > 0 && styles.countTextActive,
            ]}
          >
            {unreadCount}
          </Text>
        </View>
      </View>

      {unreadCount > 0 && (
        <Pressable
          style={({ pressed }) => [
            styles.markAllButton,
            pressed && styles.pressed,
          ]}
          onPress={() => markAllAsRead("driver", user?.email, user?.phone)}
          hitSlop={6}
        >
          <FontAwesome name="check" size={13} color={Colors.primaryDark} />
          <Text style={styles.markAllText}>Mark all as read</Text>
        </Pressable>
      )}

      {notifications.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <FontAwesome name="bell-o" size={30} color={Colors.primary} />
          </View>

          <Text style={styles.emptyTitle}>No Notifications Yet</Text>
          <Text style={styles.emptyText}>
            Your absence reports and other updates will appear here.
          </Text>
        </View>
      ) : (
        notifications.map((notification) => (
          <Pressable
            key={notification.id}
            style={({ pressed }) => [
              styles.notificationCard,
              !notification.isRead && styles.unreadCard,
              pressed && styles.pressed,
            ]}
            onPress={() => openNotification(notification)}
          >
            <View
              style={[
                styles.notificationIcon,
                { backgroundColor: getIconBg(notification.type) },
              ]}
            >
              <FontAwesome
                name={getIcon(notification.type)}
                size={18}
                color={Colors.primaryDark}
              />
            </View>

            <View style={styles.notificationInfo}>
              <View style={styles.titleRow}>
                <Text style={styles.notificationTitle}>
                  {notification.title}
                </Text>

                {!notification.isRead && <View style={styles.unreadDot} />}
              </View>

              <Text style={styles.message}>{notification.message}</Text>

              <Text style={styles.time}>
                {formatTime(notification.createdAt)}
              </Text>
            </View>
          </Pressable>
        ))
      )}

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerText: {
    flex: 1,
  },
  header: {
    gap: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 22,
  },
  heading: {
    fontSize: 26,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12.5,
    color: Colors.muted,
    marginTop: 6,
    lineHeight: 18,
    maxWidth: 250,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    ...Shadows.card,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.ink,
  },
  summarySubtitle: {
    fontSize: 12,
    color: Colors.muted,
    marginTop: 4,
  },
  countBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  countBadgeActive: {
    backgroundColor: Colors.primary,
  },
  countText: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.primaryDark,
  },
  countTextActive: {
    color: Colors.surface,
  },
  pressed: {
    opacity: 0.8,
  },
  markAllButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginBottom: 14,
    gap: 7,
    paddingRight: 4,
  },
  markAllText: {
    color: Colors.primaryDark,
    fontSize: 12.5,
    fontWeight: "700",
  },
  notificationCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
    ...Shadows.card,
  },
  unreadCard: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceTint,
  },
  notificationIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  notificationInfo: {
    flex: 1,
    marginLeft: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  notificationTitle: {
    color: Colors.ink,
    fontSize: 14,
    fontWeight: "700",
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    marginLeft: 8,
  },
  message: {
    color: Colors.muted,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 6,
  },
  time: {
    color: Colors.faint,
    fontSize: 10.5,
    marginTop: 9,
    fontWeight: "500",
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 38,
    paddingHorizontal: 28,
    alignItems: "center",
    marginTop: 14,
    ...Shadows.card,
  },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  emptyTitle: {
    color: Colors.ink,
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  emptyText: {
    color: Colors.muted,
    fontSize: 12.5,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 7,
  },
});
