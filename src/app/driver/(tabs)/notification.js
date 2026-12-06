import { FontAwesome } from "@expo/vector-icons";
import { useContext } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AuthContext } from "../../../context/AuthContext";
import { useNotifications } from "../../../hooks/useNotifications";

export default function DriverNotifications() {
  const { user } = useContext(AuthContext);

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

  function getIcon(type) {
    if (type === "absence") return "calendar-times-o";
    if (type === "service") return "bus";
    return "bell";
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
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>Notifications</Text>
          <Text style={styles.subtitle}>
            Stay updated with your student requests and activities.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <FontAwesome name="bell" size={23} color="#74836A" />
        </View>
      </View>

      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryTitle}>Your Notifications</Text>
          <Text style={styles.summarySubtitle}>
            {notifications.length} total notifications
          </Text>
        </View>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>{unreadCount}</Text>
        </View>
      </View>

      {unreadCount > 0 && (
        <Pressable
          style={styles.markAllButton}
          onPress={() => markAllAsRead("driver", user?.email, user?.phone)}
        >
          <FontAwesome name="check-double" size={14} color="#74836A" />
          <Text style={styles.markAllText}>Mark all as read</Text>
        </Pressable>
      )}

      {notifications.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <FontAwesome name="bell-o" size={34} color="#74836A" />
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
            style={[
              styles.notificationCard,
              !notification.isRead && styles.unreadCard,
            ]}
            onPress={() => markAsRead(notification.id)}
          >
            <View style={styles.notificationIcon}>
              <FontAwesome
                name={getIcon(notification.type)}
                size={20}
                color="#74836A"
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
    backgroundColor: "#F6F0E6",
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 55,
    paddingBottom: 25,
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#493B32",
  },
  subtitle: {
    fontSize: 12,
    color: "#79695B",
    marginTop: 6,
    lineHeight: 18,
    maxWidth: 250,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 25,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#493B32",
  },
  summarySubtitle: {
    fontSize: 12,
    color: "#79695B",
    marginTop: 5,
  },
  countBadge: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#74836A",
  },
  markAllButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginBottom: 15,
    gap: 7,
  },
  markAllText: {
    color: "#74836A",
    fontSize: 12,
    fontWeight: "600",
  },
  notificationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 15,
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  unreadCard: {
    borderColor: "#74836A",
    backgroundColor: "#FBFCF9",
  },
  notificationIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#EEF1E9",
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
    color: "#493B32",
    fontSize: 14,
    fontWeight: "bold",
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#74836A",
    marginLeft: 8,
  },
  message: {
    color: "#79695B",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  time: {
    color: "#A39485",
    fontSize: 10,
    marginTop: 9,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 30,
    alignItems: "center",
    marginTop: 10,
  },
  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 36,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    color: "#493B32",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 15,
  },
  emptyText: {
    color: "#79695B",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 7,
  },
});
