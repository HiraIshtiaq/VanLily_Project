import { FontAwesome } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useCallback, useState } from "react";
import ChildAvatar from "../../../components/ChildAvatar";
import Header from "../../../components/Header";
import PeerIdentityCard from "../../../components/PeerIdentityCard";
import { useDriver } from "../../../hooks/useDriver";
import {
  DROP,
  PICKUP,
  formatJourneyDate,
  formatJourneyTime,
  isJourneyCompleted,
  journeyActionLabel,
  journeyDateString,
  journeyStageLabel,
  nextJourneyStage,
} from "../../../lib/journey";
import { Colors, Radius, Shadows } from "../../../constants/design";

export default function StudentDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const {
    students,
    refresh,
    getChildJourneys,
    upsertJourneyRow,
    advanceJourney,
  } = useDriver();
  const student = students.find((item) => String(item.id) === String(id));
  const childJourneys = student ? getChildJourneys(student.id) : [];

  // 0 = today, 1 = tomorrow (the "next scheduled day" journey).
  const [dayOffset, setDayOffset] = useState(0);
  const [busyDirection, setBusyDirection] = useState(null);

  // Refresh on focus so a newly uploaded child photo appears.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const selectedDate = journeyDateString(dayOffset);

  function journeyFor(direction) {
    return (
      childJourneys.find(
        (journey) =>
          journey.direction === direction &&
          journey.journey_date === selectedDate,
      ) || null
    );
  }

  async function handleJourneyAction(direction) {
    if (!student || busyDirection) return;

    const existing = journeyFor(direction);
    const nextStage = existing
      ? nextJourneyStage(existing)
      : "en_route_pickup";

    if (existing && !nextStage) return;

    setBusyDirection(direction);
    try {
      const row =
        existing ||
        (await upsertJourneyRow({
          childId: student.id,
          direction,
          journeyDate: selectedDate,
        }));

      // advanceJourney already notifies the parent for every stage,
      // including journey completion — no extra notification needed.
      await advanceJourney(row, nextStage);
    } catch {
      Alert.alert("Error", "Could not update the journey. Try again.");
    } finally {
      setBusyDirection(null);
    }
  }

  function callParent() {
    const phone = (student.parentPhone || "").replace(/[^\d+]/g, "");
    if (!phone) {
      Alert.alert("No Phone", "No parent phone number is available.");
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() =>
      Alert.alert("Error", "Could not open the phone dialer."),
    );
  }

  if (!student) {
    return (
      <View style={styles.container}>
        <View style={styles.notFoundHeader}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.backCircle,
              pressed && styles.pressed,
            ]}
            hitSlop={8}
          >
            <FontAwesome name="angle-left" size={20} color={Colors.ink} />
          </Pressable>
        </View>

        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <FontAwesome
              name="exclamation-circle"
              size={30}
              color={Colors.muted}
            />
          </View>
          <Text style={styles.emptyTitle}>Student Not Found</Text>
          <Text style={styles.emptyText}>
            This student could not be found in your assigned students.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && styles.pressed,
            ]}
            onPress={() => router.back()}
          >
            <Text style={styles.buttonText}>Go Back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const details = [
    { label: "Class", value: student.className },
    { label: "School", value: student.school },
    { label: "Van Number", value: student.van },
    { label: "Driver", value: student.driverName || student.driver },
    { label: "Driver Phone", value: student.driverPhone || student.phone },
    { label: "Pickup Location", value: student.pickupLocation },
    { label: "Pickup Time", value: student.pickupTime },
    { label: "Arrival Time", value: student.arrivalTime },
    { label: "Home Address", value: student.homeAddress },
    { label: "Parent Instructions", value: student.instructions },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Header title="Student Details" onBack={() => router.back()} />

      <View style={styles.profileCard}>
        <View style={styles.studentIcon}>
          <ChildAvatar path={student.avatarPath} size={76} iconSize={30} />
        </View>

        <Text style={styles.studentName}>{student.name}</Text>
        <Text style={styles.studentClass}>{student.className}</Text>

        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{student.status || "Assigned"}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Journey Progress</Text>

      <View style={styles.dayToggle}>
        {[
          { offset: 0, label: "Today" },
          { offset: 1, label: "Tomorrow" },
        ].map((item) => (
          <Pressable
            key={item.offset}
            style={({ pressed }) => [
              styles.dayChip,
              dayOffset === item.offset && styles.dayChipActive,
              pressed && styles.pressed,
            ]}
            onPress={() => setDayOffset(item.offset)}
          >
            <Text
              style={[
                styles.dayChipText,
                dayOffset === item.offset && styles.dayChipTextActive,
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {[PICKUP, DROP].map((direction) => {
        const journey = journeyFor(direction);
        const completed = isJourneyCompleted(journey);
        const actionLabel = journey
          ? journeyActionLabel(journey)
          : "Start Journey";
        const isBusy = busyDirection === direction;

        return (
          <View key={direction} style={styles.journeyCard}>
            <View style={styles.journeyHeader}>
              <View style={styles.journeyIcon}>
                <FontAwesome
                  name={direction === PICKUP ? "sign-in" : "sign-out"}
                  size={15}
                  color={Colors.primaryDark}
                />
              </View>
              <View style={styles.journeyHeaderText}>
                <Text style={styles.journeyTitle}>
                  {direction === PICKUP
                    ? "Morning — Home to School"
                    : "Afternoon — School to Home"}
                </Text>
                <Text style={styles.journeyDate}>
                  {formatJourneyDate(selectedDate)}
                </Text>
              </View>
              {completed ? (
                <View style={styles.completedBadge}>
                  <FontAwesome
                    name="check-circle"
                    size={13}
                    color={Colors.surface}
                  />
                  <Text style={styles.completedBadgeText}>Done</Text>
                </View>
              ) : null}
            </View>

            <Text style={styles.journeyStage}>
              {journeyStageLabel(journey)}
            </Text>
            {journey?.updated_at ? (
              <Text style={styles.journeyUpdated}>
                Updated {formatJourneyTime(journey.updated_at)}
              </Text>
            ) : null}

            {actionLabel ? (
              <Pressable
                style={({ pressed }) => [
                  styles.journeyButton,
                  isBusy && styles.disabled,
                  pressed && styles.pressed,
                ]}
                onPress={() => handleJourneyAction(direction)}
                disabled={isBusy}
              >
                {isBusy ? (
                  <ActivityIndicator size="small" color={Colors.surface} />
                ) : (
                  <>
                    <FontAwesome
                      name="angle-right"
                      size={15}
                      color={Colors.surface}
                    />
                    <Text style={styles.journeyButtonText}>{actionLabel}</Text>
                  </>
                )}
              </Pressable>
            ) : null}
          </View>
        );
      })}

      {childJourneys.filter(
        (journey) =>
          journey.journey_date !== selectedDate ||
          isJourneyCompleted(journey),
      ).length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Journey History</Text>
          <View style={styles.detailsCard}>
            {childJourneys
              .filter(
                (journey) =>
                  journey.journey_date !== selectedDate ||
                  isJourneyCompleted(journey),
              )
              .slice(0, 8)
              .map((journey, index, list) => (
                <View
                  key={journey.id}
                  style={[
                    styles.detailRow,
                    index === list.length - 1 && styles.detailRowLast,
                  ]}
                >
                  <View style={styles.infoText}>
                    <Text style={styles.detailLabel}>
                      {formatJourneyDate(journey.journey_date)} ·{" "}
                      {journey.direction === PICKUP
                        ? "Home → School"
                        : "School → Home"}
                    </Text>
                    <Text style={styles.detailValue}>
                      {journeyStageLabel(journey)}
                      {journey.completed_at
                        ? ` · ${formatJourneyTime(journey.completed_at)}`
                        : ""}
                    </Text>
                  </View>
                </View>
              ))}
          </View>
        </>
      ) : null}

      <Text style={styles.sectionTitle}>Parent Identity</Text>

      <PeerIdentityCard
        targetUserId={student.parentId}
        title="Parent CNIC"
        subtitle="Shown only because this parent is assigned to your student."
      />

      <Text style={styles.sectionTitle}>Student Information</Text>

      <View style={styles.detailsCard}>
        {details.map((item, index) => (
          <View
            key={item.label}
            style={[
              styles.detailRow,
              index === details.length - 1 && styles.detailRowLast,
            ]}
          >
            <Text style={styles.detailLabel}>{item.label}</Text>
            <Text style={styles.detailValue}>
              {item.value || "Not provided"}
            </Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Parent Contact</Text>

      <View style={styles.detailsCard}>
        <View style={styles.detailRow}>
          <View style={styles.infoText}>
            <Text style={styles.detailLabel}>Parent name</Text>
            <Text style={styles.detailValue}>
              {student.parentName || "Not provided"}
            </Text>
          </View>
        </View>
        <View style={[styles.detailRow, styles.detailRowLast]}>
          <View style={styles.infoText}>
            <Text style={styles.detailLabel}>Phone</Text>
            <Text style={styles.detailValue}>
              {student.parentPhone || "Not provided"}
            </Text>
          </View>
          {student.parentPhone ? (
            <Pressable
              style={({ pressed }) => [
                styles.callButton,
                pressed && styles.pressed,
              ]}
              onPress={callParent}
            >
              <FontAwesome name="phone" size={14} color={Colors.surface} />
              <Text style={styles.callButtonText}>Call</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.bottomSpace} />
    </ScrollView>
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
  pressed: {
    opacity: 0.85,
  },
  notFoundHeader: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 8,
  },
  backCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: "center",
    marginBottom: 26,
    ...Shadows.card,
  },
  studentIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  studentName: {
    color: Colors.ink,
    fontSize: 21,
    fontWeight: "800",
    marginTop: 14,
    letterSpacing: -0.2,
  },
  studentClass: {
    color: Colors.muted,
    fontSize: 13,
    marginTop: 5,
  },
  statusBadge: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 15,
    paddingVertical: 7,
    marginTop: 14,
  },
  statusText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  sectionTitle: {
    color: Colors.ink,
    fontSize: 16.5,
    fontWeight: "800",
    marginBottom: 13,
    letterSpacing: -0.1,
  },
  journeyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    marginBottom: 14,
    gap: 10,
    ...Shadows.card,
  },
  dayToggle: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  dayChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: "center",
  },
  dayChipActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  dayChipText: {
    color: Colors.muted,
    fontWeight: "700",
    fontSize: 13,
  },
  dayChipTextActive: {
    color: Colors.surface,
  },
  journeyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  journeyIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  journeyHeaderText: {
    flex: 1,
  },
  journeyTitle: {
    color: Colors.ink,
    fontSize: 14,
    fontWeight: "800",
  },
  journeyDate: {
    color: Colors.muted,
    fontSize: 11.5,
    marginTop: 2,
  },
  completedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  completedBadgeText: {
    color: Colors.surface,
    fontSize: 11,
    fontWeight: "800",
  },
  journeyStage: {
    color: Colors.ink,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 4,
  },
  journeyUpdated: {
    color: Colors.muted,
    fontSize: 11.5,
  },
  disabled: {
    opacity: 0.6,
  },
  journeyButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  journeyButtonText: {
    color: Colors.surface,
    fontSize: 13.5,
    fontWeight: "700",
  },
  callButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignSelf: "center",
  },
  callButtonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 12.5,
  },
  detailsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 17,
    ...Shadows.card,
  },
  detailRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSoft,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    color: Colors.muted,
    fontSize: 11.5,
    fontWeight: "600",
    marginBottom: 5,
  },
  detailValue: {
    color: Colors.ink,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 26,
    marginTop: -60,
  },
  emptyIcon: {
    width: 74,
    height: 74,
    borderRadius: 24,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    color: Colors.ink,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  emptyText: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingHorizontal: 24,
    paddingVertical: 13,
    marginTop: 20,
  },
  buttonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14,
  },
  bottomSpace: {
    height: 30,
  },
});
