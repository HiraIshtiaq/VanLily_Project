import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useContext } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AuthContext } from "../../../context/AuthContext";
import { availableDrivers } from "../../../data/drivers";
import { parentChildren } from "../../../data/mockData";
import { useDriver } from "../../../hooks/useDriver";
import { useParent } from "../../../hooks/useParent";
import { useTransport } from "../../../hooks/useTransport";

export default function DriverHome() {
  const router = useRouter();
  const { user } = useContext(AuthContext);
  const { getDriverStudents } = useDriver();
  const { getDriverRequests } = useTransport();
  const { getDriverChangeRequests } = useParent();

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

  const requests = driver ? getDriverRequests(driver.id) : [];
  const changeRequests = driver ? getDriverChangeRequests(driver.id) : [];

  const pendingRequests = requests.filter(
    (request) => request.status === "Pending",
  );

  const pendingChangeRequests = changeRequests.filter(
    (request) => request.status === "Pending",
  );

  const totalPendingRequests =
    pendingRequests.length + pendingChangeRequests.length;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.name}>
            {driver ? driver.name : user?.name || "Driver"}
          </Text>
          <Text style={styles.subtitle}>Here is your daily overview.</Text>
        </View>

        <View style={styles.profileIcon}>
          <FontAwesome name="user" size={25} color="#74836A" />
        </View>
      </View>

      {driver ? (
        <View style={styles.vanCard}>
          <View style={styles.vanIcon}>
            <FontAwesome name="bus" size={25} color="#74836A" />
          </View>

          <View style={styles.vanInfo}>
            <Text style={styles.vanLabel}>Your Van</Text>
            <Text style={styles.vanName}>{driver.van}</Text>
            <Text style={styles.vanPhone}>{driver.phone}</Text>
          </View>

          <FontAwesome name="check-circle" size={21} color="#74836A" />
        </View>
      ) : (
        <View style={styles.warningCard}>
          <Text style={styles.warningTitle}>Driver Profile Not Linked</Text>
          <Text style={styles.warningText}>
            Your account phone number must match an available driver's phone
            number.
          </Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Overview</Text>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <FontAwesome name="users" size={20} color="#74836A" />
          </View>
          <Text style={styles.statNumber}>{students.length}</Text>
          <Text style={styles.statLabel}>Total Students</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.requestIcon}>
            <FontAwesome name="envelope" size={19} color="#C18A35" />
          </View>
          <Text style={styles.statNumber}>{totalPendingRequests}</Text>
          <Text style={styles.statLabel}>Pending Requests</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Quick Actions</Text>

      <Pressable
        style={styles.actionCard}
        onPress={() => router.push("/driver/requests")}
      >
        <View style={styles.actionIcon}>
          <FontAwesome name="user-plus" size={21} color="#74836A" />
        </View>

        <View style={styles.actionInfo}>
          <Text style={styles.actionTitle}>Student Requests</Text>
          <Text style={styles.actionSubtitle}>
            Review and manage parent requests
          </Text>
        </View>

        <FontAwesome name="angle-right" size={22} color="#79695B" />
      </Pressable>

      <Pressable
        style={styles.actionCard}
        onPress={() => router.push("/driver/students")}
      >
        <View style={styles.actionIcon}>
          <FontAwesome name="users" size={21} color="#74836A" />
        </View>

        <View style={styles.actionInfo}>
          <Text style={styles.actionTitle}>My Students</Text>
          <Text style={styles.actionSubtitle}>View your assigned students</Text>
        </View>

        <FontAwesome name="angle-right" size={22} color="#79695B" />
      </Pressable>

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
    paddingTop: 55,
    paddingBottom: 25,
  },
  greeting: {
    color: "#79695B",
    fontSize: 14,
  },
  name: {
    color: "#493B32",
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 4,
  },
  subtitle: {
    color: "#79695B",
    fontSize: 13,
    marginTop: 6,
  },
  profileIcon: {
    width: 48,
    height: 48,
    borderRadius: 25,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
  },
  vanCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
  },
  vanIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  vanInfo: {
    flex: 1,
    marginLeft: 13,
  },
  vanLabel: {
    color: "#79695B",
    fontSize: 12,
  },
  vanName: {
    color: "#493B32",
    fontWeight: "bold",
    fontSize: 17,
    marginTop: 3,
  },
  vanPhone: {
    color: "#79695B",
    fontSize: 12,
    marginTop: 3,
  },
  warningCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 16,
    marginBottom: 25,
  },
  warningTitle: {
    color: "#493B32",
    fontWeight: "bold",
    fontSize: 15,
  },
  warningText: {
    color: "#79695B",
    fontSize: 13,
    marginTop: 6,
    lineHeight: 19,
  },
  sectionTitle: {
    color: "#493B32",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 14,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 27,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 16,
  },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  requestIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#F8F0E2",
    alignItems: "center",
    justifyContent: "center",
  },
  statNumber: {
    color: "#493B32",
    fontSize: 25,
    fontWeight: "bold",
    marginTop: 12,
  },
  statLabel: {
    color: "#79695B",
    fontSize: 12,
    marginTop: 4,
  },
  actionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  actionIcon: {
    width: 43,
    height: 43,
    borderRadius: 11,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  actionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  actionTitle: {
    color: "#493B32",
    fontSize: 14,
    fontWeight: "bold",
  },
  actionSubtitle: {
    color: "#79695B",
    fontSize: 11,
    marginTop: 5,
  },
  bottomSpace: {
    height: 30,
  },
});
