import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useContext, useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { useParent } from "../../../hooks/useParent";
import { goBack } from "../../../lib/goBack";
import { Colors, Radius, Shadows } from "../../../constants/design";

export default function ChangeDriver() {
  const { id } = useLocalSearchParams();
  const { user } = useContext(AuthContext);

  const { getChildById, loaded, addDriverChangeRequest } = useParent();

  const child = getChildById(id);
  const [sending, setSending] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [drivers, setDrivers] = useState(undefined);
  const [monthlyFee, setMonthlyFee] = useState("");

  useEffect(() => {
    fetchDriversWithSchools().then(setDrivers);
  }, []);

  if (!child) {
    return (
      <MissingScreen
        title="Change Driver"
        loading={!loaded}
        message="Child not found."
      />
    );
  }

  const matchingDrivers = (drivers || []).filter((driver) => {
    const servesSchool = (driver.schools || []).some(
      (school) => school.name === child.school,
    );

    const isCurrentDriver =
      driver.id === child.driverId || driver.name === child.driver;

    return servesSchool && !isCurrentDriver && driver.availableSeats > 0;
  });

  function callDriver(phone) {
    Linking.openURL(`tel:${phone}`).catch(() =>
      Alert.alert("Error", "Could not open the phone dialer."),
    );
  }

  async function submitRequest() {
    if (sending) return;
    if (!selectedDriver) {
      Alert.alert("Select Driver", "Please select a driver first.");
      return;
    }

    const feeAmount = Number(monthlyFee);

    if (!Number.isFinite(feeAmount) || feeAmount <= 0) {
      Alert.alert(
        "Monthly Fee Required",
        "Please enter the monthly fee for the new driver.",
      );
      return;
    }

    const schoolRoute = selectedDriver.schools.find(
      (school) => school.name === child.school,
    );

    setSending(true);
    try {
      await addDriverChangeRequest({
      childId: child.id,
      childName: child.name,
      className: child.className,
      school: child.school,
      schoolId:
        child.schoolId ||
        drivers
          .flatMap((item) => item.schools || [])
          .find((item) => item.name === child.school)?.schoolId ||
        null,

      parentName: user?.name,
      parentPhone: user?.phone,
      parentEmail: user?.email,

      homeAddress: child.homeAddress,
      pickupLocation: child.pickupLocation,
      instructions: child.instructions,

      currentDriver: child.driver,
      newDriverId: selectedDriver.id,
      newDriver: selectedDriver.name,
      newDriverPhone: selectedDriver.phone,
      van: selectedDriver.van,
      pickupTime: schoolRoute.pickupTime,
      dropTime: schoolRoute.dropTime,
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
      "Your driver change request is pending. Your current driver remains assigned until the new driver accepts.",
      [
        {
          text: "OK",
          onPress: goBack,
        },
      ],
    );

    setSelectedDriver(null);
    setMonthlyFee("");
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerWrap}>
        <Header title="Change Driver" onBack={goBack} />
      </View>

      <KeyboardScrollView
        bottomInset
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.childBox}>
          <Text style={styles.sectionLabel}>CHILD DETAILS</Text>
          <Text style={styles.childName}>{child.name}</Text>
          <Text style={styles.info}>{child.school}</Text>
          <Text style={styles.info}>Current Driver: {child.driver}</Text>
        </View>

        <Text style={styles.heading}>Available Drivers</Text>
        <Text style={styles.subtitle}>Drivers serving {child.school}</Text>

        {drivers === undefined ? (
          <ActivityIndicator color={Colors.primaryDark} />
        ) : matchingDrivers.length === 0 ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}>
              <FontAwesome name="car" size={24} color={Colors.muted} />
            </View>
            <Text style={styles.emptyText}>
              {drivers
                ? "No available drivers found for this school."
                : "Could not load the drivers. Check your connection and open this screen again."}
            </Text>
          </View>
        ) : (
          matchingDrivers.map((driver) => {
            const schoolRoute = driver.schools.find(
              (school) => school.name === child.school,
            );

            const isSelected = selectedDriver?.id === driver.id;

            return (
              <Pressable
                key={driver.id}
                style={({ pressed }) => [
                  styles.driverCard,
                  isSelected && styles.selectedCard,
                  pressed && styles.pressed,
                ]}
                onPress={() => setSelectedDriver(driver)}
              >
                <View style={styles.driverTop}>
                  <View style={styles.driverIcon}>
                    <FontAwesome
                      name="user"
                      size={20}
                      color={Colors.primaryDark}
                    />
                  </View>

                  <View style={styles.driverDetails}>
                    <Text style={styles.driverName}>{driver.name}</Text>
                    <Text style={styles.info}>Van: {driver.van}</Text>
                  </View>

                  <FontAwesome
                    name={isSelected ? "check-circle" : "circle-o"}
                    size={22}
                    color={isSelected ? Colors.primary : Colors.border}
                  />
                </View>

                <View style={styles.detailRow}>
                  <FontAwesome name="phone" size={14} color={Colors.muted} />
                  <Text style={styles.info}>{driver.phone}</Text>
                </View>

                <View style={styles.detailRow}>
                  <FontAwesome name="users" size={14} color={Colors.muted} />
                  <Text style={styles.info}>
                    {driver.availableSeats} seats available
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <FontAwesome name="clock-o" size={14} color={Colors.muted} />
                  <Text style={styles.info}>
                    Pickup: {schoolRoute.pickupTime || "Not provided"} | Drop:{" "}
                    {schoolRoute.dropTime || "Not provided"}
                  </Text>
                </View>

                <View style={styles.routeBox}>
                  <Text style={styles.routeTitle}>Pickup Areas</Text>
                  <Text style={styles.routeText}>
                    {schoolRoute.pickupAreas.join(", ") || "Not provided"}
                  </Text>

                  <Text style={styles.routeTitle}>Drop-off Areas</Text>
                  <Text style={styles.routeText}>
                    {schoolRoute.dropAreas.join(", ") || "Not provided"}
                  </Text>
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.callButton,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => callDriver(driver.phone)}
                >
                  <FontAwesome name="phone" size={14} color={Colors.ink} />
                  <Text style={styles.callText}>Call Driver</Text>
                </Pressable>
              </Pressable>
            );
          })
        )}

        {matchingDrivers.length > 0 && (
          <>
            <Text style={styles.label}>New Monthly Transport Fee (Rs.) *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter proposed monthly fee"
              placeholderTextColor={Colors.faint}
              keyboardType="numeric"
              value={monthlyFee}
              onChangeText={setMonthlyFee}
            />
            <Text style={styles.helperText}>
              This fee will be sent to the new driver for approval. A fee record
              that already exists for this month stays unchanged.
            </Text>
          </>
        )}

        {matchingDrivers.length > 0 && (
          <Pressable
            style={({ pressed }) => [
              styles.submitButton,
              (!selectedDriver || sending) && styles.disabledButton,
              pressed && styles.pressed,
            ]}
            onPress={submitRequest}
          >
            <Text style={styles.submitText}>Send Change Request</Text>
          </Pressable>
        )}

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
  childBox: {
    backgroundColor: Colors.primaryTint,
    borderWidth: 1,
    borderColor: Colors.primarySoft,
    padding: 17,
    borderRadius: Radius.lg,
    marginBottom: 24,
  },
  sectionLabel: {
    color: Colors.primaryDark,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 9,
  },
  childName: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.ink,
    marginBottom: 5,
    letterSpacing: -0.2,
  },
  heading: {
    fontSize: 19,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.2,
  },
  subtitle: {
    color: Colors.muted,
    fontSize: 13,
    marginTop: 5,
    marginBottom: 16,
  },
  pressed: {
    opacity: 0.85,
  },
  driverCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 16,
    marginBottom: 15,
    ...Shadows.card,
  },
  selectedCard: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
    backgroundColor: Colors.surfaceTint,
  },
  driverTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 13,
  },
  driverIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  driverDetails: {
    flex: 1,
    marginLeft: 12,
  },
  driverName: {
    fontSize: 15.5,
    fontWeight: "700",
    color: Colors.ink,
  },
  info: {
    fontSize: 12.5,
    color: Colors.muted,
    marginTop: 5,
    lineHeight: 18,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  routeBox: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    padding: 13,
    borderRadius: Radius.md,
    marginTop: 13,
  },
  routeTitle: {
    color: Colors.ink,
    fontWeight: "800",
    fontSize: 12,
    letterSpacing: 0.3,
    marginTop: 6,
  },
  routeText: {
    color: Colors.muted,
    fontSize: 12.5,
    marginTop: 4,
    lineHeight: 18,
  },
  callButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 12,
    marginTop: 14,
    backgroundColor: Colors.surface,
  },
  callText: {
    color: Colors.ink,
    fontWeight: "700",
    fontSize: 13.5,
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
    marginBottom: 12,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: Radius.md,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 10,
  },
  disabledButton: {
    opacity: 0.5,
  },
  submitText: {
    color: Colors.surface,
    fontSize: 15,
    fontWeight: "700",
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    ...Shadows.card,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyText: {
    color: Colors.muted,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 20,
  },
  bottomSpace: {
    height: 20,
  },
});
