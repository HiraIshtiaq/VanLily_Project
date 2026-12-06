import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useContext } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AuthContext } from "../../context/AuthContext";
import { availableDrivers } from "../../data/drivers";
import { parentChildren } from "../../data/mockData";
import { useDriver } from "../../hooks/useDriver";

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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="arrow-left" size={20} color="#493B32" />
        </Pressable>

        <Text style={styles.title}>My Students</Text>

        <View style={{ width: 20 }} />
      </View>

      <Text style={styles.subtitle}>Students assigned to your van</Text>

      <ScrollView showsVerticalScrollIndicator={false}>
        {students.length === 0 ? (
          <View style={styles.empty}>
            <FontAwesome name="users" size={42} color="#74836A" />
            <Text style={styles.emptyTitle}>No Students Yet</Text>
            <Text style={styles.emptyText}>
              Students will appear here when you accept their transport
              requests.
            </Text>

            <Pressable
              style={styles.button}
              onPress={() => router.push("/driver/requests")}
            >
              <Text style={styles.buttonText}>View Requests</Text>
            </Pressable>
          </View>
        ) : (
          students.map((student) => (
            <Pressable
              key={student.id}
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: "/driver/student/[id]",
                  params: { id: student.id },
                })
              }
            >
              <View style={styles.studentIcon}>
                <FontAwesome name="child" size={22} color="#74836A" />
              </View>

              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>{student.name}</Text>
                <Text style={styles.detail}>{student.school}</Text>
                <Text style={styles.detail}>{student.className}</Text>
              </View>

              <FontAwesome name="angle-right" size={22} color="#79695B" />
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
    backgroundColor: "#F6F0E6",
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 55,
    paddingBottom: 18,
  },
  title: {
    color: "#493B32",
    fontSize: 21,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#79695B",
    fontSize: 13,
    marginBottom: 18,
  },
  empty: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 25,
    alignItems: "center",
    marginTop: 30,
  },
  emptyTitle: {
    color: "#493B32",
    fontSize: 18,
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
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 18,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 15,
    marginBottom: 12,
  },
  studentIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  studentInfo: {
    flex: 1,
    marginLeft: 12,
  },
  studentName: {
    color: "#493B32",
    fontSize: 15,
    fontWeight: "bold",
  },
  detail: {
    color: "#79695B",
    fontSize: 12,
    marginTop: 4,
  },
});
