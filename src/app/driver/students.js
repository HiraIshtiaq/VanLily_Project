import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useContext } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Header from "../../components/Header";
import { AuthContext } from "../../context/AuthContext";
import { availableDrivers } from "../../data/drivers";
import { parentChildren } from "../../data/mockData";
import { useDriver } from "../../hooks/useDriver";
import { Colors, Radius, Shadows } from "../../constants/design";

export default function DriverStudents() {
  const router = useRouter();
  const { user } = useContext(AuthContext);
  const { getDriverStudents } = useDriver();

  const driver = availableDrivers.find((item) => item.phone === user?.phone);

  const contextStudents = driver ? getDriverStudents(driver.id) : [];

  const defaultStudents = driver
    ? parentChildren.filter(
        (child) => child.phone === driver.phone || child.driver === driver.name,
      )
    : [];

  const students = [
    ...defaultStudents,
    ...contextStudents.filter(
      (student) =>
        !defaultStudents.some(
          (child) => String(child.id) === String(student.id),
        ),
    ),
  ];

  function getStatusColor(status) {
    if (status === "Arrived") return Colors.primary;
    if (status === "Absent") return Colors.danger;
    if (status === "Approaching") return Colors.accent;
    return Colors.muted;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerWrap}>
        <Header
          title="My Students"
          subtitle="Students assigned to your van"
          onBack={() => router.back()}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {students.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <FontAwesome name="users" size={26} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No Students Yet</Text>
            <Text style={styles.emptyText}>
              Students will appear here when you accept their transport
              requests.
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.button,
                pressed && styles.pressed,
              ]}
              onPress={() => router.push("/driver/requests")}
            >
              <Text style={styles.buttonText}>View Requests</Text>
            </Pressable>
          </View>
        ) : (
          students.map((student) => (
            <Pressable
              key={student.id}
              style={({ pressed }) => [
                styles.card,
                pressed && styles.cardPressed,
              ]}
              onPress={() =>
                router.push({
                  pathname: "/driver/student/[id]",
                  params: { id: student.id },
                })
              }
            >
              <View style={styles.studentIcon}>
                <FontAwesome
                  name="child"
                  size={20}
                  color={Colors.primaryDark}
                />
              </View>

              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>{student.name}</Text>
                <Text style={styles.detail}>{student.school}</Text>
                <Text style={styles.detail}>{student.className}</Text>
              </View>

              {student.status ? (
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: getStatusColor(student.status) },
                  ]}
                />
              ) : null}

              <FontAwesome name="angle-right" size={20} color={Colors.faint} />
            </Pressable>
          ))
        )}

        <View style={{ height: 25 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerWrap: {
    paddingHorizontal: 20,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  pressed: {
    opacity: 0.85,
  },
  cardPressed: {
    transform: [{ scale: 0.985 }],
  },
  empty: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 36,
    paddingHorizontal: 26,
    alignItems: "center",
    marginTop: 30,
    ...Shadows.card,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 21,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  emptyTitle: {
    color: Colors.ink,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  emptyText: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingHorizontal: 22,
    paddingVertical: 13,
    marginTop: 20,
  },
  buttonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    marginBottom: 12,
    ...Shadows.card,
  },
  studentIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  studentInfo: {
    flex: 1,
    marginLeft: 13,
  },
  studentName: {
    color: Colors.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  detail: {
    color: Colors.muted,
    fontSize: 12,
    marginTop: 4,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
});
