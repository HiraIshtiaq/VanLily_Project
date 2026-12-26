import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useContext } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Header from "../../../components/Header";
import { AuthContext } from "../../../context/AuthContext";
import { availableDrivers } from "../../../data/drivers";
import { parentChildren } from "../../../data/mockData";
import { useDriver } from "../../../hooks/useDriver";
import { useNotifications } from "../../../hooks/useNotifications";
import { useParent } from "../../../hooks/useParent";
import { Colors, Radius, Shadows } from "../../../constants/design";

export default function StudentDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user } = useContext(AuthContext);
  const { students } = useDriver();
  const { notifyStudentsParents } = useNotifications();
  const { updateChildStatus } = useParent();

  const driver = availableDrivers.find((item) => item.phone === user?.phone);

  const defaultStudents = driver
    ? parentChildren.filter(
        (child) => child.phone === driver.phone || child.driver === driver.name,
      )
    : [];

  const contextStudents = driver
    ? students.filter(
        (student) => String(student.driverId) === String(driver.id),
      )
    : [];

  const allStudents = [
    ...defaultStudents.filter(
      (child) =>
        !contextStudents.some(
          (student) => String(student.id) === String(child.id),
        ),
    ),
    ...contextStudents,
  ];

  const student = allStudents.find((item) => String(item.id) === String(id));

  function updateJourney(status, title, message) {
    if (!student) return;

    updateChildStatus(student.id, status);

    notifyStudentsParents([student], {
      title,
      message,
      type: "journey",
      relatedId: student.id,
    });

    Alert.alert(
      "Status Updated",
      `${student.name}'s parent has been notified.`,
    );
  }

  if (!student) {
    return (
      <View style={styles.container}>
        <View style={styles.notFoundHeader}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.backCircle,
              pressed && styles.pressed,
            ]}
            hitSlop={8}
          >
            <FontAwesome name="angle-left" size={20} color={Colors.ink} />
          </Pressable>
        </View>

        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <FontAwesome
              name="exclamation-circle"
              size={30}
              color={Colors.muted}
            />
          </View>
          <Text style={styles.emptyTitle}>Student Not Found</Text>
          <Text style={styles.emptyText}>
            This student could not be found in your assigned students.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && styles.pressed,
            ]}
            onPress={() => router.back()}
          >
            <Text style={styles.buttonText}>Go Back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const details = [
    { label: "Class", value: student.className },
    { label: "School", value: student.school },
    { label: "Van Number", value: student.van },
    { label: "Driver", value: student.driverName || student.driver },
    { label: "Driver Phone", value: student.driverPhone || student.phone },
    { label: "Pickup Location", value: student.pickupLocation },
    { label: "Pickup Time", value: student.pickupTime },
    { label: "Arrival Time", value: student.arrivalTime },
    { label: "Home Address", value: student.homeAddress },
    { label: "Parent Instructions", value: student.instructions },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Header title="Student Details" onBack={() => router.back()} />

      <View style={styles.profileCard}>
        <View style={styles.studentIcon}>
          <FontAwesome name="child" size={32} color={Colors.primaryDark} />
        </View>

        <Text style={styles.studentName}>{student.name}</Text>
        <Text style={styles.studentClass}>{student.className}</Text>

        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{student.status || "Assigned"}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Journey Updates</Text>

      <View style={styles.journeyCard}>
        <Pressable
          style={({ pressed }) => [
            styles.journeyButton,
            styles.journeyButtonSage,
            pressed && styles.pressed,
          ]}
          onPress={() =>
            updateJourney(
              "Picked Up from Home",
              "Picked Up from Home",
              `${student.name} has been picked up from home.`,
            )
          }
        >
          <FontAwesome name="home" size={17} color={Colors.surface} />
          <Text style={styles.journeyButtonText}>Picked Up from Home</Text>
        </Pressable>

        <View style={styles.journeyRow}>
          <Pressable
            style={({ pressed }) => [
              styles.journeyButtonHalf,
              pressed && styles.pressed,
            ]}
            onPress={() =>
              updateJourney(
                "Arrived at School",
                "Arrived at School",
                `${student.name} has arrived safely at school.`,
              )
            }
          >
            <FontAwesome
              name="graduation-cap"
              size={16}
              color={Colors.primaryDark}
            />
            <Text style={[styles.journeyButtonText, styles.journeyButtonTextDark]}>
              Arrived at School
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.journeyButtonHalf,
              pressed && styles.pressed,
            ]}
            onPress={() =>
              updateJourney(
                "Picked Up from School",
                "Picked Up from School",
                `${student.name} has been picked up from school.`,
              )
            }
          >
            <FontAwesome name="bus" size={16} color={Colors.primaryDark} />
            <Text style={[styles.journeyButtonText, styles.journeyButtonTextDark]}>
              Picked Up from School
            </Text>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.journeyButton,
            styles.journeyButtonInk,
            pressed && styles.pressed,
          ]}
          onPress={() =>
            updateJourney(
              "Arrived Home",
              "Arrived Home",
              `${student.name} has arrived home safely.`,
            )
          }
        >
          <FontAwesome name="check-circle" size={17} color={Colors.surface} />
          <Text style={styles.journeyButtonText}>Arrived Home</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Student Information</Text>

      <View style={styles.detailsCard}>
        {details.map((item, index) => (
          <View
            key={item.label}
            style={[
              styles.detailRow,
              index === details.length - 1 && styles.detailRowLast,
            ]}
          >
            <Text style={styles.detailLabel}>{item.label}</Text>
            <Text style={styles.detailValue}>
              {item.value || "Not provided"}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.bottomSpace} />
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
    paddingBottom: 30,
  },
  pressed: {
    opacity: 0.85,
  },
  notFoundHeader: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 8,
  },
  backCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: "center",
    marginBottom: 26,
    ...Shadows.card,
  },
  studentIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  studentName: {
    color: Colors.ink,
    fontSize: 21,
    fontWeight: "800",
    marginTop: 14,
    letterSpacing: -0.2,
  },
  studentClass: {
    color: Colors.muted,
    fontSize: 13,
    marginTop: 5,
  },
  statusBadge: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 15,
    paddingVertical: 7,
    marginTop: 14,
  },
  statusText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  sectionTitle: {
    color: Colors.ink,
    fontSize: 16.5,
    fontWeight: "800",
    marginBottom: 13,
    letterSpacing: -0.1,
  },
  journeyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    marginBottom: 26,
    gap: 10,
    ...Shadows.card,
  },
  journeyButton: {
    borderRadius: Radius.md,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  journeyButtonSage: {
    backgroundColor: Colors.primary,
  },
  journeyButtonInk: {
    backgroundColor: Colors.ink,
  },
  journeyRow: {
    flexDirection: "row",
    gap: 10,
  },
  journeyButtonHalf: {
    flex: 1,
    backgroundColor: Colors.primaryTint,
    borderWidth: 1,
    borderColor: Colors.primarySoft,
    borderRadius: Radius.md,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  journeyButtonText: {
    color: Colors.surface,
    fontSize: 13,
    fontWeight: "700",
  },
  journeyButtonTextDark: {
    color: Colors.ink,
    fontSize: 11.5,
  },
  detailsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 17,
    ...Shadows.card,
  },
  detailRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSoft,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    color: Colors.muted,
    fontSize: 11.5,
    fontWeight: "600",
    marginBottom: 5,
  },
  detailValue: {
    color: Colors.ink,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 26,
    marginTop: -60,
  },
  emptyIcon: {
    width: 74,
    height: 74,
    borderRadius: 24,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    color: Colors.ink,
    fontSize: 18,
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
    paddingHorizontal: 24,
    paddingVertical: 13,
    marginTop: 20,
  },
  buttonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14,
  },
  bottomSpace: {
    height: 30,
  },
});
