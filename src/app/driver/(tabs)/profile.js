import { FontAwesome } from "@expo/vector-icons";
import { useContext, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { AuthContext } from "../../../context/AuthContext";
import { availableDrivers } from "../../../data/drivers";
import { parentChildren } from "../../../data/mockData";
import { useDriver } from "../../../hooks/useDriver";
import { useNotifications } from "../../../hooks/useNotifications";

export default function DriverProfile() {
  const { user, signOut } = useContext(AuthContext);
  const { getDriverStudents } = useDriver();
  const { addNotification } = useNotifications();

  const [absenceDate, setAbsenceDate] = useState("");
  const [service, setService] = useState("Both");

  const driver = availableDrivers.find((item) => item.phone === user?.phone);

  const contextStudents = driver ? getDriverStudents(driver.id) : [];

  const defaultStudents = driver
    ? parentChildren.filter(
        (child) => child.phone === driver.phone || child.driver === driver.name,
      )
    : [];

  const students = [
    ...contextStudents,
    ...defaultStudents.filter(
      (child) =>
        !contextStudents.some(
          (student) => String(student.id) === String(child.id),
        ),
    ),
  ];

  function submitAbsence() {
    if (!driver) {
      Alert.alert("Driver Not Found", "Your driver account is not linked.");
      return;
    }

    if (!absenceDate.trim()) {
      Alert.alert("Date Required", "Please enter the absence date.");
      return;
    }

    const linkedParents = students
      .filter((student) => student.parentEmail)
      .filter(
        (student, index, list) =>
          list.findIndex(
            (item) =>
              item.parentEmail?.toLowerCase() ===
              student.parentEmail?.toLowerCase(),
          ) === index,
      );

    if (linkedParents.length === 0) {
      Alert.alert(
        "Parent Accounts Not Linked",
        "Your assigned students do not have linked parent accounts yet.",
      );
      return;
    }

    let message = "";

    if (service === "Pickup") {
      message = `${driver.name} will not provide pickup service on ${absenceDate}. Please make alternative transport arrangements.`;
    } else if (service === "Drop") {
      message = `${driver.name} will not provide drop service on ${absenceDate}. Please make alternative transport arrangements.`;
    } else {
      message = `${driver.name} will not provide pickup or drop services on ${absenceDate}. Please make alternative transport arrangements.`;
    }

    linkedParents.forEach((student) => {
      addNotification({
        title: "Driver Absence Notice",
        message,
        type: "service",
        recipientRole: "parent",
        recipientEmail: student.parentEmail,
        relatedId: student.id,
      });
    });

    Alert.alert(
      "Absence Submitted",
      `Your notification has been sent to ${linkedParents.length} assigned parent account(s).`,
    );

    setAbsenceDate("");
    setService("Both");
  }

  async function handleLogout() {
    await signOut();
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.heading}>My Profile</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <FontAwesome name="user" size={38} color="#74836A" />
          </View>

          <Text style={styles.name}>{user?.name || "Driver"}</Text>
          <Text style={styles.role}>Driver Account</Text>

          <View style={styles.infoRow}>
            <FontAwesome name="envelope" size={16} color="#74836A" />
            <Text style={styles.infoText}>{user?.email}</Text>
          </View>

          <View style={styles.infoRow}>
            <FontAwesome name="phone" size={17} color="#74836A" />
            <Text style={styles.infoText}>{user?.phone}</Text>
          </View>

          {driver ? (
            <View style={styles.infoRow}>
              <FontAwesome name="bus" size={17} color="#74836A" />
              <Text style={styles.infoText}>{driver.van}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.absenceCard}>
          <View style={styles.sectionHeader}>
            <FontAwesome name="calendar-times-o" size={21} color="#74836A" />
            <Text style={styles.sectionTitle}>Report Absence</Text>
          </View>

          <Text style={styles.description}>
            Inform parents in advance if you are unavailable for transport
            service.
          </Text>

          <Text style={styles.label}>Absence Date</Text>
          <TextInput
            style={styles.input}
            placeholder="DD/MM/YYYY"
            placeholderTextColor="#A99B8C"
            value={absenceDate}
            onChangeText={setAbsenceDate}
          />

          <Text style={styles.label}>Service Affected</Text>

          {["Pickup", "Drop", "Both"].map((item) => (
            <Pressable
              key={item}
              style={styles.optionRow}
              onPress={() => setService(item)}
            >
              <View style={styles.radio}>
                {service === item ? (
                  <View style={styles.radioSelected} />
                ) : null}
              </View>
              <Text style={styles.optionText}>
                {item === "Both" ? "Pickup and Drop" : item}
              </Text>
            </Pressable>
          ))}

          <Pressable style={styles.submitButton} onPress={submitAbsence}>
            <FontAwesome name="send" size={15} color="#FFFFFF" />
            <Text style={styles.submitText}>Submit Absence</Text>
          </Pressable>
        </View>

        <Pressable style={styles.logoutButton} onPress={handleLogout}>
          <FontAwesome name="sign-out" size={18} color="#A64B43" />
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>

        <View style={{ height: 110 }} />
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
  heading: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#493B32",
    marginTop: 60,
    marginBottom: 20,
  },
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 22,
    alignItems: "center",
    marginBottom: 20,
  },
  avatar: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  name: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#493B32",
  },
  role: {
    color: "#79695B",
    marginTop: 5,
    marginBottom: 18,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    paddingVertical: 9,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#F0E8DE",
  },
  infoText: {
    color: "#493B32",
    fontSize: 14,
  },
  absenceCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 18,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#493B32",
  },
  description: {
    color: "#79695B",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
    marginBottom: 18,
  },
  label: {
    color: "#493B32",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 8,
    marginTop: 10,
  },
  input: {
    backgroundColor: "#F6F0E6",
    borderWidth: 1,
    borderColor: "#E8D9C5",
    borderRadius: 9,
    padding: 13,
    color: "#493B32",
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    gap: 12,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#74836A",
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#74836A",
  },
  optionText: {
    color: "#493B32",
    fontSize: 14,
  },
  submitButton: {
    backgroundColor: "#74836A",
    borderRadius: 9,
    padding: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 20,
  },
  submitText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
  logoutButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8D9C5",
    borderRadius: 10,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  logoutText: {
    color: "#A64B43",
    fontWeight: "bold",
  },
});
