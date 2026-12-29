import { FontAwesome } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useContext, useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import KeyboardScrollView from "../../../components/KeyboardScrollView";
import Header from "../../../components/Header";
import MissingScreen from "../../../components/MissingScreen";
import { AuthContext } from "../../../context/AuthContext";
import { fetchDriversWithSchools } from "../../../lib/driverSchools";
import { useTransport } from "../../../hooks/useTransport";
import { goBack } from "../../../lib/goBack";
import { Colors, Radius, Shadows } from "../../../constants/design";

export default function DriverDetails() {
  const { id, childId, childName, className, school, schoolId, isNewChild } =
    useLocalSearchParams();

  const router = useRouter();
  const { user } = useContext(AuthContext);
  const { addJoinRequest } = useTransport();

  const [driver, setDriver] = useState(undefined);

  useEffect(() => {
    fetchDriversWithSchools().then((all) => {
      setDriver(all?.find((item) => String(item.id) === String(id)) || null);
    });
  }, [id]);

  const [parentName, setParentName] = useState(user?.name || "");
  const [parentPhone, setParentPhone] = useState(user?.phone || "");
  const [homeAddress, setHomeAddress] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [instructions, setInstructions] = useState("");
  const [sending, setSending] = useState(false);
  const [monthlyFee, setMonthlyFee] = useState("");

  if (driver === undefined) {
    return <MissingScreen title="Driver Details" loading />;
  }

  if (!driver) {
    return (
      <MissingScreen
        title="Driver Details"
        message="Could not load this driver."
      />
    );
  }

  async function submitRequest() {
    if (sending) return;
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

    setSending(true);
    try {
      await addJoinRequest({
        driverId: driver.id,
        driverName: driver.name,
        driverPhone: driver.phone,
        van: driver.van,
        childId: String(childId),
        childName: String(childName),
        className: String(className),
        school: String(school),
        schoolId: schoolId ? String(schoolId) : null,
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
    } catch {
      Alert.alert("Error", "Unable to submit your request. Please try again.");
      return;
    } finally {
      setSending(false);
    }

    Alert.alert(
      "Request Submitted",
      "Your transport request and proposed monthly fee have been sent to the driver.",
      [
        {
          text: "OK",
          onPress: () => {
            router.dismissTo("/parent");
            router.push("/parent/requests");
          },
        },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerWrap}>
        <Header title="Driver Details" onBack={goBack} />
      </View>

      <KeyboardScrollView
        bottomInset
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.driverCard}>
          {driver.avatarUrl ? (
            <Image
              source={{ uri: driver.avatarUrl }}
              style={styles.driverAvatar}
              contentFit="cover"
            />
          ) : (
            <View style={styles.driverIcon}>
              <FontAwesome name="user" size={26} color={Colors.primaryDark} />
            </View>
          )}

          <Text style={styles.driverName}>{driver.name}</Text>
          <View style={styles.driverMetaRow}>
            <FontAwesome name="bus" size={13} color={Colors.muted} />
            <Text style={styles.driverMeta}>Van: {driver.van}</Text>
          </View>
          <View style={styles.driverMetaRow}>
            <FontAwesome name="phone" size={13} color={Colors.muted} />
            <Text style={styles.driverMeta}>{driver.phone}</Text>
          </View>
          <View style={styles.seatsPill}>
            <FontAwesome name="users" size={12} color={Colors.primaryDark} />
            <Text style={styles.seatsText}>
              {driver.availableSeats} seats available
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.callButton,
              pressed && styles.pressed,
            ]}
            onPress={() =>
              Linking.openURL(`tel:${driver.phone}`).catch(() =>
                Alert.alert("Error", "Could not open the phone dialer."),
              )
            }
          >
            <FontAwesome name="phone" size={15} color={Colors.ink} />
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
              <View style={styles.routeRow}>
                <FontAwesome name="clock-o" size={13} color={Colors.muted} />
                <Text style={styles.routeText}>Pickup: {item.pickupTime || "Not provided"}</Text>
              </View>
              <View style={styles.routeRow}>
                <FontAwesome
                  name="flag-checkered"
                  size={13}
                  color={Colors.muted}
                />
                <Text style={styles.routeText}>Drop-off: {item.dropTime || "Not provided"}</Text>
              </View>
              <View style={styles.routeRow}>
                <FontAwesome name="map-marker" size={13} color={Colors.muted} />
                <Text style={styles.routeText}>
                  Pickup areas: {item.pickupAreas.join(", ") || "Not provided"}
                </Text>
              </View>
              <View style={styles.routeRow}>
                <FontAwesome name="map-marker" size={13} color={Colors.muted} />
                <Text style={styles.routeText}>
                  Drop-off areas: {item.dropAreas.join(", ") || "Not provided"}
                </Text>
              </View>
            </View>
          ))}

        <Text style={styles.heading}>Parent Details</Text>

        <Text style={styles.label}>Parent Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter parent name"
          placeholderTextColor={Colors.faint}
          value={parentName}
          onChangeText={setParentName}
        />

        <Text style={styles.label}>Parent Phone *</Text>
        <TextInput
          style={styles.input}
          placeholder="03XXXXXXXXX"
          placeholderTextColor={Colors.faint}
          keyboardType="phone-pad"
          value={parentPhone}
          onChangeText={setParentPhone}
        />

        <Text style={styles.label}>Complete Home Address *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter home address"
          placeholderTextColor={Colors.faint}
          value={homeAddress}
          onChangeText={setHomeAddress}
        />

        <Text style={styles.label}>Pickup Location *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter pickup point"
          placeholderTextColor={Colors.faint}
          value={pickupLocation}
          onChangeText={setPickupLocation}
        />

        <Text style={styles.label}>Monthly Transport Fee (Rs.) *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter proposed monthly fee"
          placeholderTextColor={Colors.faint}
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
          placeholderTextColor={Colors.faint}
          value={instructions}
          onChangeText={setInstructions}
          multiline
          textAlignVertical="top"
        />

        <Pressable
          style={({ pressed }) => [
            styles.submitButton,
            (pressed || sending) && styles.pressed,
          ]}
          onPress={submitRequest}
          disabled={sending}
        >
          <FontAwesome name="paper-plane" size={15} color={Colors.surface} />
          <Text style={styles.submitText}>{sending ? "Sending…" : "Send Join Request"}</Text>
        </Pressable>

        <View style={styles.privacyNote}>
          <FontAwesome name="lock" size={14} color={Colors.primaryDark} />
          <Text style={styles.privacyText}>
            Your child’s details and proposed fee will be included in this
            request to the selected driver.
          </Text>
        </View>

        <View style={styles.bottomSpace} />
      </KeyboardScrollView>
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
  driverCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  driverIcon: {
    width: 64,
    height: 64,
    borderRadius: 21,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  driverAvatar: {
    width: 64,
    height: 64,
    borderRadius: 21,
    marginBottom: 12,
  },
  driverName: {
    textAlign: "center",
    fontSize: 19,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.2,
  },
  driverMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 8,
  },
  driverMeta: {
    fontSize: 13,
    color: Colors.muted,
  },
  seatsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primaryTint,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 12,
  },
  seatsText: {
    color: Colors.primaryDark,
    fontSize: 11.5,
    fontWeight: "800",
  },
  callButton: {
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 13,
    width: "100%",
    marginTop: 16,
    backgroundColor: Colors.surface,
  },
  callText: {
    color: Colors.ink,
    fontWeight: "700",
    fontSize: 14,
  },
  heading: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.ink,
    marginTop: 24,
    marginBottom: 12,
    letterSpacing: -0.1,
  },
  routeCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 12,
    ...Shadows.card,
  },
  schoolName: {
    fontSize: 15,
    color: Colors.ink,
    fontWeight: "700",
    marginBottom: 8,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    marginTop: 9,
  },
  routeText: {
    flex: 1,
    color: Colors.muted,
    fontSize: 12.5,
    lineHeight: 18,
  },
  info: {
    fontSize: 12.5,
    color: Colors.muted,
    marginTop: 5,
    lineHeight: 18,
  },
  label: {
    color: Colors.ink,
    fontWeight: "700",
    fontSize: 13,
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 14,
    color: Colors.ink,
    fontSize: 14,
  },
  helperText: {
    color: Colors.faint,
    fontSize: 11.5,
    marginTop: 7,
  },
  multiline: {
    minHeight: 96,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 24,
  },
  submitText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 15,
  },
  privacyNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    padding: 13,
    marginTop: 18,
  },
  privacyText: {
    flex: 1,
    color: Colors.ink,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "500",
  },
  bottomSpace: {
    height: 30,
  },
});
