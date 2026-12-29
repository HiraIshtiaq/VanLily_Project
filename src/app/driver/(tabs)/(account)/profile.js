import { FontAwesome } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useContext, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import IdentityCard from "../../../../components/IdentityCard";
import KeyboardScrollView from "../../../../components/KeyboardScrollView";
import { Colors, Radius, Shadows } from "../../../../constants/design";
import { AuthContext } from "../../../../context/AuthContext";
import { useDriver } from "../../../../hooks/useDriver";
import { useNotifications } from "../../../../hooks/useNotifications";
import { getPublicUrl, pickImage, uploadImage } from "../../../../lib/storage";

export default function DriverProfile() {
  const { user, signOut } = useContext(AuthContext);
  const insets = useSafeAreaInsets();
  const { driver, students, addDriverAbsence, updateDriverDetails } =
    useDriver();
  const driverSchools = driver?.schools || [];
  const { notifyStudentsParents } = useNotifications();

  const [absenceDate, setAbsenceDate] = useState("");
  const [service, setService] = useState("Both");

  const [vehicleEdit, setVehicleEdit] = useState(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const van = vehicleEdit ? vehicleEdit.van : driver?.van || "";
  const capacity = vehicleEdit
    ? vehicleEdit.capacity
    : driver?.capacity
      ? String(driver.capacity)
      : "";

  function setVehicleField(key, value) {
    setVehicleEdit((previous) => ({
      van: previous?.van ?? driver?.van ?? "",
      capacity:
        previous?.capacity ?? (driver?.capacity ? String(driver.capacity) : ""),
      [key]: value,
    }));
  }

  async function saveVehicle() {
    const seats = Number(capacity);
    if (!van.trim() || !Number.isInteger(seats) || seats < 1) {
      Alert.alert(
        "Check the Details",
        "Enter the van number and the number of seats.",
      );
      return;
    }

    try {
      await updateDriverDetails({
        van: van.trim(),
        capacity: capacity.trim(),
      });
      setVehicleEdit(null);
      Alert.alert("Saved", "Your vehicle details have been updated.");
    } catch {
      Alert.alert("Error", "Could not save vehicle details. Try again.");
    }
  }

  async function changeAvatar() {
    const asset = await pickImage(false);
    if (!asset || !user?.id) return;

    setAvatarUploading(true);
    try {
      const path = `${user.id}/avatar.jpg`;
      await uploadImage("avatars", path, asset);
      const publicUrl = getPublicUrl("avatars", path);
      await updateDriverDetails({ avatarUrl: publicUrl });
      Alert.alert("Saved", "Your profile photo has been updated.");
    } catch {
      Alert.alert("Upload Failed", "Could not upload the photo. Try again.");
    } finally {
      setAvatarUploading(false);
    }
  }

  async function submitAbsence() {
    if (!driver) {
      Alert.alert("Driver Not Found", "Your driver account is not linked.");
      return;
    }

    if (!absenceDate.trim()) {
      Alert.alert("Date Required", "Please enter the absence date.");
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

    const saved = await addDriverAbsence({
      date: absenceDate.trim(),
      service,
      message,
    });
    if (!saved) {
      Alert.alert(
        "Not Submitted",
        "Your absence could not be saved. Check your connection and try again.",
      );
      return;
    }

    const sentCount = await notifyStudentsParents(students, {
      title: "Driver Absence Notice",
      message,
      type: "service",
    });

    if (sentCount === 0) {
      Alert.alert(
        "Absence Saved",
        students.length === 0
          ? "You have no assigned students to notify."
          : "Your absence is saved, but the parents could not be notified.",
      );
      return;
    }

    Alert.alert(
      "Absence Submitted",
      "Your absence notice has been sent to the parents of your assigned students.",
    );

    setAbsenceDate("");
    setService("Both");
  }

  async function handleLogout() {
    try {
      await signOut();
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  }

  return (
    <View style={styles.container}>
      <KeyboardScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12 },
        ]}
      >
        <Text style={styles.heading}>My Profile</Text>

        <View style={styles.profileCard}>
          <Pressable
            style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
            onPress={changeAvatar}
            disabled={avatarUploading}
          >
            {driver?.avatarUrl ? (
              <Image
                source={{ uri: driver.avatarUrl }}
                style={styles.avatarImage}
                contentFit="cover"
              />
            ) : avatarUploading ? (
              <ActivityIndicator color={Colors.primaryDark} />
            ) : (
              <FontAwesome name="user" size={32} color={Colors.primaryDark} />
            )}
            <View style={styles.avatarBadge}>
              <FontAwesome name="camera" size={10} color={Colors.surface} />
            </View>
          </Pressable>

          <Text style={styles.name}>{user?.name || "Driver"}</Text>
          <View style={styles.rolePill}>
            <Text style={styles.role}>Driver Account</Text>
          </View>

          {driver ? (
            <View style={styles.vanPill}>
              <FontAwesome name="bus" size={13} color={Colors.accent} />
              <Text style={styles.vanText}>{driver.van}</Text>
            </View>
          ) : null}

          <View style={styles.infoList}>
            <View style={styles.infoRow}>
              <FontAwesome name="envelope" size={15} color={Colors.muted} />
              <Text style={styles.infoText}>{user?.email}</Text>
            </View>

            <View style={styles.infoRow}>
              <FontAwesome name="phone" size={15} color={Colors.muted} />
              <Text style={styles.infoText}>{user?.phone}</Text>
            </View>
          </View>
        </View>

        <View style={styles.absenceCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <FontAwesome name="bus" size={17} color={Colors.primaryDark} />
            </View>
            <Text style={styles.sectionTitle}>Vehicle Information</Text>
          </View>

          <Text style={styles.label}>Van Registration Number</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. LEA-1234"
            placeholderTextColor={Colors.faint}
            value={van}
            onChangeText={(value) => setVehicleField("van", value)}
          />

          <Text style={styles.label}>Seat Capacity</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 14"
            placeholderTextColor={Colors.faint}
            keyboardType="number-pad"
            value={capacity}
            onChangeText={(value) => setVehicleField("capacity", value)}
          />

          <Pressable
            style={({ pressed }) => [
              styles.submitButton,
              pressed && styles.pressed,
            ]}
            onPress={saveVehicle}
          >
            <FontAwesome name="save" size={15} color={Colors.surface} />
            <Text style={styles.submitText}>Save Vehicle Details</Text>
          </Pressable>
        </View>

        <IdentityCard />

        <View style={styles.absenceCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <FontAwesome
                name="calendar-times-o"
                size={17}
                color={Colors.primaryDark}
              />
            </View>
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
            placeholderTextColor={Colors.faint}
            value={absenceDate}
            onChangeText={setAbsenceDate}
          />

          <Text style={styles.label}>Service Affected</Text>

          {[
            { key: "Pickup", label: "Pickup only" },
            { key: "Drop", label: "Drop-off only" },
            { key: "Both", label: "Pickup and Drop" },
          ].map((item) => (
            <Pressable
              key={item.key}
              style={({ pressed }) => [
                styles.optionRow,
                service === item.key && styles.optionRowActive,
                pressed && styles.pressed,
              ]}
              onPress={() => setService(item.key)}
            >
              <View
                style={[
                  styles.radio,
                  service === item.key && styles.radioActive,
                ]}
              >
                {service === item.key ? (
                  <View style={styles.radioSelected} />
                ) : null}
              </View>
              <Text
                style={[
                  styles.optionText,
                  service === item.key && styles.optionTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}

          <Pressable
            style={({ pressed }) => [
              styles.submitButton,
              pressed && styles.pressed,
            ]}
            onPress={submitAbsence}
          >
            <FontAwesome name="send" size={15} color={Colors.surface} />
            <Text style={styles.submitText}>Submit Absence</Text>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.schoolsCard,
            pressed && styles.pressed,
          ]}
          onPress={() => router.navigate("/driver/schools")}
        >
          <View style={styles.sectionIcon}>
            <FontAwesome
              name="graduation-cap"
              size={17}
              color={Colors.primaryDark}
            />
          </View>
          <View style={styles.schoolsInfo}>
            <Text style={styles.sectionTitle}>My Schools</Text>
            <Text style={styles.schoolsSubtitle}>
              {driverSchools.length === 0
                ? "Add schools your van serves"
                : `${driverSchools.length} school${driverSchools.length === 1 ? "" : "s"} on your route`}
            </Text>
          </View>
          <FontAwesome name="angle-right" size={18} color={Colors.muted} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.pressed,
          ]}
          onPress={handleLogout}
        >
          <FontAwesome name="sign-out" size={17} color={Colors.danger} />
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>

        <View style={{ height: 20 }} />
      </KeyboardScrollView>
    </View>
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
  heading: {
    fontSize: 27,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.3,
    marginBottom: 22,
  },
  pressed: {
    opacity: 0.85,
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 24,
    alignItems: "center",
    marginBottom: 22,
    ...Shadows.card,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 26,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    overflow: "visible",
  },
  avatarImage: {
    width: 82,
    height: 82,
    borderRadius: 26,
  },
  avatarBadge: {
    position: "absolute",
    right: -4,
    bottom: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primaryDark,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  name: {
    textAlign: "center",
    fontSize: 21,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.2,
  },
  rolePill: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 5,
    marginTop: 10,
  },
  role: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.primaryDark,
  },
  vanPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 6,
    marginTop: 12,
  },
  vanText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: Colors.accent,
  },
  infoList: {
    width: "100%",
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSoft,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    paddingVertical: 9,
    gap: 12,
  },
  infoText: {
    color: Colors.ink,
    fontSize: 14,
    fontWeight: "600",
  },
  absenceCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 19,
    marginBottom: 20,
    ...Shadows.card,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  sectionIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.1,
  },
  description: {
    color: Colors.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 12,
    marginBottom: 18,
  },
  label: {
    color: Colors.ink,
    fontSize: 13.5,
    fontWeight: "700",
    marginBottom: 9,
    marginTop: 12,
  },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 14,
    color: Colors.ink,
    fontSize: 14,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 12,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    marginHorizontal: -10,
  },
  optionRowActive: {
    backgroundColor: Colors.primaryTint,
  },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: {
    borderColor: Colors.primaryDark,
  },
  radioSelected: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Colors.primaryDark,
  },
  optionText: {
    color: Colors.muted,
    fontSize: 14,
    fontWeight: "500",
  },
  optionTextActive: {
    color: Colors.ink,
    fontWeight: "700",
  },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 15,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 20,
  },
  submitText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14.5,
  },
  schoolsCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 17,
    marginBottom: 20,
    ...Shadows.card,
  },
  schoolsInfo: {
    flex: 1,
  },
  schoolsSubtitle: {
    color: Colors.muted,
    fontSize: 12.5,
    marginTop: 3,
  },
  logoutButton: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.danger,
    borderRadius: Radius.md,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  logoutText: {
    color: Colors.danger,
    fontWeight: "700",
    fontSize: 14.5,
  },
});
