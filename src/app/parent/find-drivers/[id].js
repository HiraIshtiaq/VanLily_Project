import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useContext, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { AuthContext } from "../../../context/AuthContext";
import { availableDrivers } from "../../../data/drivers";
import { useTransport } from "../../../hooks/useTransport";

export default function DriverDetails() {
  const { id, childId, childName, className, school, isNewChild } =
    useLocalSearchParams();

  const router = useRouter();
  const { user } = useContext(AuthContext);
  const { addJoinRequest } = useTransport();

  const driver = availableDrivers.find((item) => item.id === String(id));

  const [parentName, setParentName] = useState(user?.name || "");
  const [parentPhone, setParentPhone] = useState(user?.phone || "");
  const [homeAddress, setHomeAddress] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [instructions, setInstructions] = useState("");
  const [monthlyFee, setMonthlyFee] = useState("");

  if (!driver) {
    return (
      <View style={styles.center}>
        <Text>Driver not found.</Text>
      </View>
    );
  }

  function submitRequest() {
    if (!childName || !className || !school) {
      Alert.alert(
        "Missing Information",
        "Please select child, school and class.",
      );
      return;
    }

    if (
      !parentName.trim() ||
      !parentPhone.trim() ||
      !homeAddress.trim() ||
      !pickupLocation.trim() ||
      !monthlyFee.trim()
    ) {
      Alert.alert("Missing Information", "Please fill in all required fields.");
      return;
    }

    const feeAmount = Number(monthlyFee);

    if (!Number.isFinite(feeAmount) || feeAmount <= 0) {
      Alert.alert("Invalid Fee", "Please enter a valid monthly fee.");
      return;
    }

    const schoolRoute = driver.schools.find(
      (item) => item.name === String(school),
    );

    if (!schoolRoute) {
      Alert.alert(
        "School Not Served",
        "This driver does not provide service to the selected school.",
      );
      return;
    }

    if (driver.availableSeats <= 0) {
      Alert.alert("No Seats Available", "This driver has no available seats.");
      return;
    }

    addJoinRequest({
      driverId: driver.id,
      driverName: driver.name,
      driverPhone: driver.phone,
      van: driver.van,
      childId: String(childId),
      childName: String(childName),
      className: String(className),
      school: String(school),
      isNewChild: isNewChild === "true",
      parentName: parentName.trim(),
      parentPhone: parentPhone.trim(),
      parentEmail: user?.email || "",
      homeAddress: homeAddress.trim(),
      pickupLocation: pickupLocation.trim(),
      pickupTime: schoolRoute.pickupTime,
      dropTime: schoolRoute.dropTime,
      instructions: instructions.trim(),
      monthlyFee: feeAmount,
    });

    Alert.alert(
      "Request Submitted",
      "Your transport request and proposed monthly fee have been sent to the driver.",
      [
        {
          text: "OK",
          onPress: () => router.replace("/parent/requests"),
        },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="arrow-left" size={20} color="#493B32" />
        </Pressable>
        <Text style={styles.headerTitle}>Driver Details</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.driverCard}>
          <View style={styles.driverIcon}>
            <FontAwesome name="user" size={28} color="#74836A" />
          </View>

          <Text style={styles.driverName}>{driver.name}</Text>
          <Text style={styles.info}>Van: {driver.van}</Text>
          <Text style={styles.info}>{driver.phone}</Text>
          <Text style={styles.info}>
            {driver.availableSeats} seats available
          </Text>

          <Pressable
            style={styles.callButton}
            onPress={() => Linking.openURL(`tel:${driver.phone}`)}
          >
            <FontAwesome name="phone" size={15} color="#493B32" />
            <Text style={styles.callText}>Call Driver</Text>
          </Pressable>
        </View>

        <Text style={styles.heading}>Selected Child Details</Text>

        <View style={styles.routeCard}>
          <Text style={styles.schoolName}>{childName}</Text>
          <Text style={styles.info}>Class: {className}</Text>
          <Text style={styles.info}>School: {school}</Text>
        </View>

        <Text style={styles.heading}>School Route</Text>

        {driver.schools
          .filter((item) => item.name === String(school))
          .map((item) => (
            <View key={item.name} style={styles.routeCard}>
              <Text style={styles.schoolName}>{item.name}</Text>
              <Text style={styles.info}>Pickup: {item.pickupTime}</Text>
              <Text style={styles.info}>Drop-off: {item.dropTime}</Text>
              <Text style={styles.info}>
                Pickup areas: {item.pickupAreas.join(", ")}
              </Text>
              <Text style={styles.info}>
                Drop-off areas: {item.dropAreas.join(", ")}
              </Text>
            </View>
          ))}

        <Text style={styles.heading}>Parent Details</Text>

        <Text style={styles.label}>Parent Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter parent name"
          value={parentName}
          onChangeText={setParentName}
        />

        <Text style={styles.label}>Parent Phone *</Text>
        <TextInput
          style={styles.input}
          placeholder="03XXXXXXXXX"
          keyboardType="phone-pad"
          value={parentPhone}
          onChangeText={setParentPhone}
        />

        <Text style={styles.label}>Complete Home Address *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter home address"
          value={homeAddress}
          onChangeText={setHomeAddress}
        />

        <Text style={styles.label}>Pickup Location *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter pickup point"
          value={pickupLocation}
          onChangeText={setPickupLocation}
        />

        <Text style={styles.label}>Monthly Transport Fee (Rs.) *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter proposed monthly fee"
          keyboardType="numeric"
          value={monthlyFee}
          onChangeText={setMonthlyFee}
        />
        <Text style={styles.helperText}>
          This fee will be sent to the driver for approval.
        </Text>

        <Text style={styles.label}>Additional Instructions</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Any important information for the driver"
          value={instructions}
          onChangeText={setInstructions}
          multiline
          textAlignVertical="top"
        />

        <Pressable style={styles.submitButton} onPress={submitRequest}>
          <Text style={styles.submitText}>Send Join Request</Text>
        </Pressable>

        <View style={styles.privacyNote}>
          <FontAwesome name="lock" size={15} color="#74836A" />
          <Text style={styles.privacyText}>
            Your child's details and proposed fee will be included in this
            request to the selected driver.
          </Text>
        </View>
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
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 55,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#493B32",
  },
  driverCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8D9C5",
  },
  driverIcon: {
    width: 58,
    height: 58,
    borderRadius: 30,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
  },
  driverName: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#493B32",
    marginTop: 10,
  },
  info: {
    fontSize: 13,
    color: "#79695B",
    marginTop: 6,
  },
  callButton: {
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#74836A",
    borderRadius: 9,
    padding: 11,
    width: "100%",
    marginTop: 15,
  },
  callText: {
    color: "#493B32",
    fontWeight: "bold",
  },
  heading: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#493B32",
    marginTop: 23,
    marginBottom: 12,
  },
  routeCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 14,
    marginBottom: 10,
  },
  schoolName: {
    fontSize: 15,
    color: "#493B32",
    fontWeight: "bold",
  },
  label: {
    color: "#493B32",
    fontWeight: "bold",
    fontSize: 13,
    marginTop: 15,
    marginBottom: 7,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8D9C5",
    borderRadius: 9,
    padding: 13,
    color: "#493B32",
    fontSize: 14,
  },
  helperText: {
    color: "#79695B",
    fontSize: 11,
    marginTop: 6,
  },
  multiline: {
    minHeight: 90,
  },
  submitButton: {
    backgroundColor: "#74836A",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
    marginTop: 22,
  },
  submitText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  privacyNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 15,
    marginBottom: 30,
  },
  privacyText: {
    flex: 1,
    color: "#79695B",
    fontSize: 12,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F6F0E6",
  },
});
