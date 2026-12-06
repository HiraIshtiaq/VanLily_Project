import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { availableDrivers } from "../../data/drivers";
import { useNotifications } from "../../hooks/useNotifications";
import { useParent } from "../../hooks/useParent";

export default function AbsenceScreen() {
  const router = useRouter();
  const { childId } = useLocalSearchParams();
  const { childrenList, addAbsenceRequest } = useParent();
  const { addNotification } = useNotifications();

  const [selectedChild, setSelectedChild] = useState(
    childId ? String(childId) : "",
  );
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");

  function submitRequest() {
    if (!selectedChild || !date.trim() || !reason.trim()) {
      Alert.alert("Missing Information", "Please fill in all fields.");
      return;
    }

    const child = childrenList.find(
      (item) => String(item.id) === String(selectedChild),
    );

    if (!child) {
      Alert.alert("Child Not Found", "Please select a valid child.");
      return;
    }

    const driver = availableDrivers.find(
      (item) =>
        item.phone === child.driverPhone ||
        item.phone === child.phone ||
        item.name === child.driverName ||
        item.name === child.driver,
    );

    addAbsenceRequest({
      childId: String(child.id),
      childName: child.name,
      date: date.trim(),
      reason: reason.trim(),
    });

    if (driver) {
      addNotification({
        title: "Absence Reported",
        message: `${child.name} will be absent on ${date.trim()}. Reason: ${reason.trim()}`,
        type: "absence",
        recipientRole: "driver",
        recipientPhone: driver.phone,
        relatedId: child.id,
      });
    }

    Alert.alert(
      "Request Submitted",
      driver
        ? "Your absence request has been submitted and the assigned driver has been notified."
        : "Your absence request has been submitted, but the assigned driver could not be identified.",
      [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ],
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="angle-left" size={25} color="#493B32" />
        </Pressable>
        <Text style={styles.headerTitle}>Report Absence</Text>
        <View style={{ width: 25 }} />
      </View>

      <View style={styles.intro}>
        <View style={styles.iconCircle}>
          <FontAwesome name="calendar-times-o" size={25} color="#A64B43" />
        </View>
        <Text style={styles.title}>Absence Request</Text>
        <Text style={styles.subtitle}>
          Inform the driver that your child will not be using the van service.
        </Text>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.label}>Select Child</Text>

        {childrenList.map((child) => (
          <Pressable
            key={child.id}
            style={[
              styles.childOption,
              selectedChild === String(child.id) && styles.selectedOption,
            ]}
            onPress={() => setSelectedChild(String(child.id))}
          >
            <View style={styles.childOptionInfo}>
              <FontAwesome name="user-circle" size={22} color="#74836A" />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.childName}>{child.name}</Text>
                <Text style={styles.school}>{child.school}</Text>
              </View>
            </View>

            <FontAwesome
              name={
                selectedChild === String(child.id) ? "check-circle" : "circle-o"
              }
              size={20}
              color="#74836A"
            />
          </Pressable>
        ))}

        <Text style={styles.label}>Absence Date</Text>
        <TextInput
          style={styles.input}
          placeholder="DD/MM/YYYY"
          placeholderTextColor="#A39485"
          value={date}
          onChangeText={setDate}
        />

        <Text style={styles.label}>Reason for Absence</Text>
        <TextInput
          style={[styles.input, styles.reasonInput]}
          placeholder="Enter reason for absence"
          placeholderTextColor="#A39485"
          value={reason}
          onChangeText={setReason}
          multiline
          textAlignVertical="top"
        />

        <Pressable style={styles.submitButton} onPress={submitRequest}>
          <Text style={styles.submitText}>Submit Request</Text>
        </Pressable>
      </View>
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
  intro: {
    alignItems: "center",
    marginBottom: 25,
  },
  iconCircle: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: "#F2E6DF",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#493B32",
    marginTop: 12,
  },
  subtitle: {
    fontSize: 13,
    color: "#79695B",
    textAlign: "center",
    marginTop: 7,
    lineHeight: 20,
  },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 17,
  },
  label: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#493B32",
    marginBottom: 11,
    marginTop: 13,
  },
  childOption: {
    borderWidth: 1,
    borderColor: "#E8D9C5",
    borderRadius: 11,
    padding: 13,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  selectedOption: {
    borderColor: "#74836A",
    backgroundColor: "#EEF1E9",
  },
  childOptionInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  childName: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#493B32",
  },
  school: {
    fontSize: 11,
    color: "#79695B",
    marginTop: 3,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E8D9C5",
    borderRadius: 10,
    padding: 13,
    fontSize: 13,
    color: "#493B32",
    backgroundColor: "#FFFFFF",
  },
  reasonInput: {
    height: 100,
  },
  submitButton: {
    backgroundColor: "#74836A",
    padding: 15,
    borderRadius: 11,
    alignItems: "center",
    marginTop: 25,
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
});
