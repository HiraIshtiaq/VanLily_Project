import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useContext } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AuthContext } from "../../../context/AuthContext";
import { availableDrivers } from "../../../data/drivers";
import { parentChildren } from "../../../data/mockData";
import { useDriver } from "../../../hooks/useDriver";

export default function StudentDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user } = useContext(AuthContext);
  const { students } = useDriver();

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
    ...defaultStudents,
    ...contextStudents.filter(
      (student) =>
        !defaultStudents.some(
          (child) => String(child.id) === String(student.id),
        ),
    ),
  ];

  const student = allStudents.find((item) => String(item.id) === String(id));

  if (!student) {
    return (
      <View style={styles.container}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <FontAwesome name="arrow-left" size={20} color="#493B32" />
        </Pressable>

        <View style={styles.empty}>
          <FontAwesome name="exclamation-circle" size={40} color="#74836A" />
          <Text style={styles.emptyTitle}>Student Not Found</Text>
          <Text style={styles.emptyText}>
            This student could not be found in your assigned students.
          </Text>
          <Pressable style={styles.button} onPress={() => router.back()}>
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
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="arrow-left" size={20} color="#493B32" />
        </Pressable>

        <Text style={styles.headerTitle}>Student Details</Text>

        <View style={{ width: 20 }} />
      </View>

      <View style={styles.profileCard}>
        <View style={styles.studentIcon}>
          <FontAwesome name="child" size={35} color="#74836A" />
        </View>

        <Text style={styles.studentName}>{student.name}</Text>
        <Text style={styles.studentClass}>{student.className}</Text>

        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{student.status || "Assigned"}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Student Information</Text>

      <View style={styles.detailsCard}>
        {details.map((item) => (
          <View key={item.label} style={styles.detailRow}>
            <Text style={styles.detailLabel}>{item.label}</Text>
            <Text style={styles.detailValue}>
              {item.value || "Not provided"}
            </Text>
          </View>
        ))}
      </View>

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
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 55,
    paddingBottom: 22,
  },
  headerTitle: {
    color: "#493B32",
    fontSize: 20,
    fontWeight: "bold",
  },
  backButton: {
    paddingTop: 55,
  },
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 22,
    alignItems: "center",
    marginBottom: 25,
  },
  studentIcon: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  studentName: {
    color: "#493B32",
    fontSize: 21,
    fontWeight: "bold",
    marginTop: 14,
  },
  studentClass: {
    color: "#79695B",
    fontSize: 13,
    marginTop: 5,
  },
  statusBadge: {
    backgroundColor: "#EEF1E9",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginTop: 13,
  },
  statusText: {
    color: "#74836A",
    fontSize: 12,
    fontWeight: "bold",
  },
  sectionTitle: {
    color: "#493B32",
    fontSize: 17,
    fontWeight: "bold",
    marginBottom: 12,
  },
  detailsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    paddingHorizontal: 16,
  },
  detailRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F0E8DD",
  },
  detailLabel: {
    color: "#79695B",
    fontSize: 12,
    marginBottom: 5,
  },
  detailValue: {
    color: "#493B32",
    fontSize: 14,
    fontWeight: "600",
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  emptyTitle: {
    color: "#493B32",
    fontSize: 19,
    fontWeight: "bold",
    marginTop: 15,
  },
  emptyText: {
    color: "#79695B",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
  },
  button: {
    backgroundColor: "#74836A",
    borderRadius: 9,
    paddingHorizontal: 22,
    paddingVertical: 12,
    marginTop: 18,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
