import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import KeyboardScrollView from "../../components/KeyboardScrollView";
import Header from "../../components/Header";
import { useNotifications } from "../../hooks/useNotifications";
import { useParent } from "../../hooks/useParent";
import { goBack } from "../../lib/goBack";
import { Colors, Radius, Shadows } from "../../constants/design";

export default function AbsenceScreen() {
  const { childId } = useLocalSearchParams();
  const { childrenList, addAbsenceRequest } = useParent();
  const { addNotification } = useNotifications();
  const activeChildren = childrenList.filter((child) => child.driverId);

  const [selectedChild, setSelectedChild] = useState(
    childId ? String(childId) : "",
  );
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);

  async function submitRequest() {
    if (sending) return;
    if (!selectedChild || !date.trim() || !reason.trim()) {
      Alert.alert("Missing Information", "Please fill in all fields.");
      return;
    }

    const child = activeChildren.find(
      (item) => String(item.id) === String(selectedChild),
    );

    if (!child) {
      Alert.alert("Child Not Found", "Please select a valid child.");
      return;
    }

    setSending(true);
    try {
      await addAbsenceRequest({
        childId: String(child.id),
        childName: child.name,
        date: date.trim(),
        reason: reason.trim(),
      });
    } catch {
      Alert.alert("Error", "Unable to submit your absence request.");
      setSending(false);
      return;
    }

    let driverNotified = false;
    if (child.driverPhone) {
      driverNotified = await addNotification({
        title: "Absence Reported",
        message: `${child.name} will be absent on ${date.trim()}. Reason: ${reason.trim()}`,
        type: "absence",
        recipientRole: "driver",
        recipientPhone: child.driverPhone,
        relatedId: child.id,
      });
    }

    setSending(false);

    Alert.alert(
      "Request Submitted",
      driverNotified
        ? "Your absence request has been submitted and the assigned driver has been notified."
        : "Your absence request has been submitted, but the assigned driver could not be notified.",
      [
        {
          text: "OK",
          onPress: goBack,
        },
      ],
    );
  }

  return (
    <KeyboardScrollView
      bottomInset
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Header title="Report Absence" onBack={goBack} />

      <View style={styles.intro}>
        <View style={styles.iconCircle}>
          <FontAwesome
            name="calendar-times-o"
            size={26}
            color={Colors.danger}
          />
        </View>
        <Text style={styles.title}>Absence Request</Text>
        <Text style={styles.subtitle}>
          Inform the driver that your child will not be using the van service.
        </Text>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.label}>Select Child</Text>

        {activeChildren.map((child) => (
          <Pressable
            key={child.id}
            style={({ pressed }) => [
              styles.childOption,
              selectedChild === String(child.id) && styles.selectedOption,
              pressed && styles.pressed,
            ]}
            onPress={() => setSelectedChild(String(child.id))}
          >
            <View style={styles.childOptionInfo}>
              <View style={styles.childAvatar}>
                <FontAwesome name="user-circle" size={20} color={Colors.primaryDark} />
              </View>
              <View style={styles.childText}>
                <Text style={styles.childName}>{child.name}</Text>
                <Text style={styles.school}>{child.school}</Text>
              </View>
            </View>

            <FontAwesome
              name={
                selectedChild === String(child.id) ? "check-circle" : "circle-o"
              }
              size={20}
              color={
                selectedChild === String(child.id)
                  ? Colors.primary
                  : Colors.border
              }
            />
          </Pressable>
        ))}

        <Text style={styles.label}>Absence Date</Text>
        <TextInput
          style={styles.input}
          placeholder="DD/MM/YYYY"
          placeholderTextColor={Colors.faint}
          value={date}
          onChangeText={setDate}
        />

        <Text style={styles.label}>Reason for Absence</Text>
        <TextInput
          style={[styles.input, styles.reasonInput]}
          placeholder="Enter reason for absence"
          placeholderTextColor={Colors.faint}
          value={reason}
          onChangeText={setReason}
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
          <FontAwesome name="send" size={15} color={Colors.surface} />
          <Text style={styles.submitText}>{sending ? "Sending…" : "Submit Request"}</Text>
        </Pressable>
      </View>

      <View style={styles.bottomSpace} />
    </KeyboardScrollView>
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
  intro: {
    alignItems: "center",
    marginTop: 8,
    marginBottom: 26,
  },
  iconCircle: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: Colors.dangerSoft,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: Colors.ink,
    marginTop: 14,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.muted,
    textAlign: "center",
    marginTop: 7,
    lineHeight: 20,
    maxWidth: 280,
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    ...Shadows.card,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.ink,
    marginBottom: 10,
    marginTop: 16,
    letterSpacing: 0.1,
  },
  childOption: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 13,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    backgroundColor: Colors.surface,
  },
  pressed: {
    opacity: 0.8,
  },
  selectedOption: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
    backgroundColor: Colors.primaryTint,
  },
  childText: {
    flex: 1,
    marginLeft: 12,
  },
  childOptionInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  childAvatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  childName: {
    fontSize: 13.5,
    fontWeight: "700",
    color: Colors.ink,
  },
  school: {
    fontSize: 11.5,
    color: Colors.muted,
    marginTop: 3,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 14,
    fontSize: 14,
    color: Colors.ink,
    backgroundColor: Colors.surfaceAlt,
  },
  reasonInput: {
    minHeight: 100,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    padding: 15,
    borderRadius: Radius.md,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    marginTop: 24,
  },
  submitText: {
    color: Colors.surface,
    fontSize: 14.5,
    fontWeight: "700",
  },
  bottomSpace: {
    height: 30,
  },
});
