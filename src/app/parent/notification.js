import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const notifications = [
  {
    id: "1",
    title: "Van Approaching",
    message: "Ayesha's van is approximately 5 minutes away from home.",
    time: "7:40 AM",
    icon: "bus",
    color: "#74836A",
  },
  {
    id: "2",
    title: "Pickup Completed",
    message: "Ali has been picked up by his assigned driver.",
    time: "7:35 AM",
    icon: "check-circle",
    color: "#74836A",
  },
  {
    id: "3",
    title: "School Arrival",
    message: "Ayesha has arrived at The City School.",
    time: "Yesterday",
    icon: "graduation-cap",
    color: "#74836A",
  },
  {
    id: "4",
    title: "Fee Reminder",
    message: "Monthly van fee payment is due soon.",
    time: "Yesterday",
    icon: "bell",
    color: "#C18B45",
  },
];

export default function ParentNotifications() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="angle-left" size={25} color="#493B32" />
        </Pressable>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={{ width: 25 }} />
      </View>

      <Text style={styles.subtitle}>
        Updates about your children's van journeys
      </Text>

      {notifications.map((item) => (
        <View key={item.id} style={styles.notificationCard}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: item.color + "20" },
            ]}
          >
            <FontAwesome name={item.icon} size={19} color={item.color} />
          </View>

          <View style={styles.notificationContent}>
            <View style={styles.titleRow}>
              <Text style={styles.notificationTitle}>{item.title}</Text>
              <Text style={styles.time}>{item.time}</Text>
            </View>

            <Text style={styles.message}>{item.message}</Text>
          </View>
        </View>
      ))}

      <View style={styles.bottomSpace} />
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
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#493B32",
  },
  subtitle: {
    fontSize: 13,
    color: "#79695B",
    marginBottom: 20,
  },
  notificationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 15,
    flexDirection: "row",
    marginBottom: 12,
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  notificationContent: {
    flex: 1,
    marginLeft: 12,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },
  notificationTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#493B32",
  },
  time: {
    fontSize: 10,
    color: "#79695B",
  },
  message: {
    fontSize: 12,
    color: "#79695B",
    lineHeight: 18,
    marginTop: 6,
  },
  bottomSpace: {
    height: 30,
  },
});
