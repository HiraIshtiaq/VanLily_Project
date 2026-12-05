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
  View,
} from "react-native";
import { AuthContext } from "../../../context/AuthContext";
import { availableDrivers } from "../../../data/drivers";
import { useParent } from "../../../hooks/useParent";

export default function ChangeDriver() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useContext(AuthContext);

  const { getChildById, addDriverChangeRequest } = useParent();

  const child = getChildById(id);
  const [selectedDriver, setSelectedDriver] = useState(null);

  if (!child) {
    return (
      <View style={styles.center}>
        <Text>Child not found.</Text>
      </View>
    );
  }

  const matchingDrivers = availableDrivers.filter((driver) => {
    const servesSchool = driver.schools.some(
      (school) => school.name === child.school,
    );

    const isCurrentDriver = driver.name === child.driver;

    return servesSchool && !isCurrentDriver && driver.availableSeats > 0;
  });

  function callDriver(phone) {
    Linking.openURL(`tel:${phone}`);
  }

  function submitRequest() {
    if (!selectedDriver) {
      Alert.alert("Select Driver", "Please select a driver first.");
      return;
    }

    const schoolRoute = selectedDriver.schools.find(
      (school) => school.name === child.school,
    );

    addDriverChangeRequest({
      childId: child.id,
      childName: child.name,
      className: child.className,
      school: child.school,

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
    });

    Alert.alert(
      "Request Submitted",
      "Your driver change request is pending. Your current driver remains assigned until the new driver accepts.",
      [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ],
    );

    setSelectedDriver(null);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="arrow-left" size={20} color="#493B32" />
        </Pressable>

        <Text style={styles.headerTitle}>Change Driver</Text>

        <View style={{ width: 20 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.childBox}>
          <Text style={styles.sectionLabel}>CHILD DETAILS</Text>
          <Text style={styles.childName}>{child.name}</Text>
          <Text style={styles.info}>{child.school}</Text>
          <Text style={styles.info}>Current Driver: {child.driver}</Text>
        </View>

        <Text style={styles.heading}>Available Drivers</Text>
        <Text style={styles.subtitle}>Drivers serving {child.school}</Text>

        {matchingDrivers.length === 0 ? (
          <View style={styles.emptyBox}>
            <FontAwesome name="car" size={28} color="#79695B" />
            <Text style={styles.emptyText}>
              No available drivers found for this school.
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
                style={[styles.driverCard, isSelected && styles.selectedCard]}
                onPress={() => setSelectedDriver(driver)}
              >
                <View style={styles.driverTop}>
                  <View style={styles.driverIcon}>
                    <FontAwesome name="user" size={22} color="#74836A" />
                  </View>

                  <View style={styles.driverDetails}>
                    <Text style={styles.driverName}>{driver.name}</Text>
                    <Text style={styles.info}>Van: {driver.van}</Text>
                  </View>

                  <FontAwesome
                    name={isSelected ? "check-circle" : "circle-o"}
                    size={22}
                    color={isSelected ? "#74836A" : "#B5A99B"}
                  />
                </View>

                <View style={styles.detailRow}>
                  <FontAwesome name="phone" size={15} color="#79695B" />
                  <Text style={styles.info}>{driver.phone}</Text>
                </View>

                <View style={styles.detailRow}>
                  <FontAwesome name="users" size={15} color="#79695B" />
                  <Text style={styles.info}>
                    {driver.availableSeats} seats available
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <FontAwesome name="clock-o" size={15} color="#79695B" />
                  <Text style={styles.info}>
                    Pickup: {schoolRoute.pickupTime} | Drop:{" "}
                    {schoolRoute.dropTime}
                  </Text>
                </View>

                <View style={styles.routeBox}>
                  <Text style={styles.routeTitle}>Pickup Areas</Text>
                  <Text style={styles.info}>
                    {schoolRoute.pickupAreas.join(", ")}
                  </Text>

                  <Text style={styles.routeTitle}>Drop-off Areas</Text>
                  <Text style={styles.info}>
                    {schoolRoute.dropAreas.join(", ")}
                  </Text>
                </View>

                <Pressable
                  style={styles.callButton}
                  onPress={() => callDriver(driver.phone)}
                >
                  <FontAwesome name="phone" size={15} color="#493B32" />
                  <Text style={styles.callText}>Call Driver</Text>
                </Pressable>
              </Pressable>
            );
          })
        )}

        {matchingDrivers.length > 0 && (
          <Pressable
            style={[
              styles.submitButton,
              !selectedDriver && styles.disabledButton,
            ]}
            onPress={submitRequest}
          >
            <Text style={styles.submitText}>Send Change Request</Text>
          </Pressable>
        )}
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
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#493B32",
  },
  childBox: {
    backgroundColor: "#EEF1E9",
    padding: 16,
    borderRadius: 14,
    marginBottom: 22,
  },
  sectionLabel: {
    color: "#74836A",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 8,
  },
  childName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#493B32",
    marginBottom: 5,
  },
  heading: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#493B32",
  },
  subtitle: {
    color: "#79695B",
    marginTop: 5,
    marginBottom: 15,
  },
  driverCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8D9C5",
    borderRadius: 14,
    padding: 15,
    marginBottom: 15,
  },
  selectedCard: {
    borderColor: "#74836A",
    borderWidth: 2,
  },
  driverTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  driverIcon: {
    width: 45,
    height: 45,
    borderRadius: 25,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  driverDetails: {
    flex: 1,
    marginLeft: 12,
  },
  driverName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#493B32",
  },
  info: {
    fontSize: 13,
    color: "#79695B",
    marginTop: 5,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 7,
  },
  routeBox: {
    backgroundColor: "#F6F0E6",
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
  },
  routeTitle: {
    color: "#493B32",
    fontWeight: "bold",
    fontSize: 13,
    marginTop: 4,
  },
  callButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#74836A",
    borderRadius: 9,
    padding: 11,
    marginTop: 13,
  },
  callText: {
    color: "#493B32",
    fontWeight: "bold",
  },
  submitButton: {
    backgroundColor: "#74836A",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 5,
    marginBottom: 30,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  emptyBox: {
    backgroundColor: "#FFFFFF",
    padding: 25,
    borderRadius: 12,
    alignItems: "center",
  },
  emptyText: {
    color: "#79695B",
    textAlign: "center",
    marginTop: 12,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F6F0E6",
  },
});
