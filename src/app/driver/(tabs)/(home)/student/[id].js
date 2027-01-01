import { FontAwesome } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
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
import ChildAvatar from "../../../../../components/ChildAvatar";
import Header from "../../../../../components/Header";
import MissingScreen from "../../../../../components/MissingScreen";
import NoticeCard from "../../../../../components/NoticeCard";
import PeerIdentityCard from "../../../../../components/PeerIdentityCard";
import StudentDistances from "../../../../../components/StudentDistances";
import { Colors, Radius, Shadows } from "../../../../../constants/design";
import { useDriver } from "../../../../../hooks/useDriver";
import { useDriverPosition } from "../../../../../hooks/useDriverPosition";
import { useLocationSharing } from "../../../../../hooks/useLocationSharing";
import { useToday } from "../../../../../hooks/useToday";
import {
  activeJourney,
  journeyDestination,
} from "../../../../../lib/arrivalAlerts";
import { goBack } from "../../../../../lib/goBack";
import { confirmEndService } from "../../../../../lib/transportService";
import {
  DROP,
  PICKUP,
  formatJourneyDate,
  formatJourneyTime,
  isJourneyCompleted,
  journeyActionLabel,
  journeyDateString,
  journeyHistoryLabel,
  journeyStageLabel,
  nextJourneyStage,
} from "../../../../../lib/journey";

export default function StudentDetails() {
  const { id } = useLocalSearchParams();
  const {
    driver,
    journeys,
    students,
    loaded,
    refresh,
    getChildJourneys,
    ensureJourneyRow,
    advanceJourney,
  } = useDriver();
  const student = students.find((item) => String(item.id) === String(id));
  const childJourneys = student ? getChildJourneys(student.id) : [];

  const { sharing, startTrip } = useLocationSharing();
  const { position, status: positionStatus, enable } = useDriverPosition();

  const today = useToday();
  const [busyDirection, setBusyDirection] = useState(null);
  const [ending, setEnding] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  function journeyFor(direction) {
    return (
      childJourneys.find(
        (journey) =>
          journey.direction === direction && journey.journey_date === today,
      ) || null
    );
  }

  async function shareLocation() {
    const problem = await startTrip();
    if (problem) Alert.alert("Location Not Shared", problem);
  }

  function handleJourneyAction(direction) {
    if (!student || busyDirection) return;

    if (journeyDateString() !== today) {
      refresh();
      return;
    }

    const existing = journeyFor(direction);
    const starting = !existing || existing.stage === "scheduled";

    const other = journeyFor(direction === PICKUP ? DROP : PICKUP);
    if (starting && journeyDestination(other)) {
      Alert.alert(
        "Finish the Other Journey First",
        direction === DROP
          ? "The morning journey is still open. Complete it until it shows Done, then start the afternoon journey."
          : "The afternoon journey is still open. Complete it until it shows Done, then start the morning journey.",
      );
      return;
    }

    if (starting && !sharing) {
      Alert.alert(
        "Share Your Location?",
        "Location sharing is off. Parents will not see the van or get arrival alerts for this journey.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Start Without Sharing",
            onPress: () => updateJourney(direction),
          },
          {
            text: "Share and Start",
            onPress: async () => {
              await shareLocation();
              await updateJourney(direction);
            },
          },
        ],
      );
      return;
    }
    updateJourney(direction);
  }

  async function updateJourney(direction) {
    const existing = journeyFor(direction);
    const nextStage = existing ? nextJourneyStage(existing) : "en_route_pickup";

    if (existing && !nextStage) return;

    setBusyDirection(direction);
    try {
      const row =
        existing ||
        (await ensureJourneyRow({
          childId: student.id,
          direction,
          journeyDate: today,
        }));

      if (!existing && row.stage !== "scheduled") {
        Alert.alert(
          "Journey Already Started",
          "This journey was started earlier. Its current progress is shown now.",
        );
        return;
      }

      await advanceJourney(row, nextStage);
    } catch {
      Alert.alert("Error", "Could not update the journey. Try again.");
    } finally {
      setBusyDirection(null);
    }
  }

  function endService() {
    confirmEndService({
      childId: student.id,
      message: `${student.name} will be removed from your students and no new monthly fees will be created. Past fee records are kept.`,
      onStart: () => setEnding(true),
      onEnd: (ended) => {
        setEnding(false);
        if (!ended) return;
        goBack();
        refresh();
      },
    });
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
      <MissingScreen
        title="Student Details"
        loading={!loaded}
        message="This student is not in your assigned students."
      />
    );
  }

  const history = childJourneys
    .filter(
      (journey) =>
        journey.journey_date < today ||
        (journey.journey_date === today && isJourneyCompleted(journey)),
    )
    .slice(0, 8);

  const details = [
    { label: "Class", value: student.className },
    { label: "School", value: student.school },
    { label: "Van Number", value: student.van },
    { label: "Driver", value: student.driverName || student.driver },
    { label: "Driver Phone", value: student.driverPhone || student.phone },
    { label: "Pickup Location", value: student.pickupLocation },
    { label: "Pickup Time", value: student.pickupTime },
    { label: "Drop-off Time", value: student.arrivalTime },
    { label: "Home Address", value: student.homeAddress },
    { label: "Parent Instructions", value: student.instructions },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Header title="Student Details" onBack={goBack} />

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

      {activeJourney(journeys, student.id, today) && !sharing ? (
        <NoticeCard
          title="Your location is not shared"
          text="This journey is active, but the parent cannot see the van and will not get arrival alerts."
          actionLabel="Start Trip"
          onPress={shareLocation}
        />
      ) : null}

      <Text style={styles.sectionTitle}>Distance and Time</Text>

      <View style={[styles.detailsCard, styles.distanceCard]}>
        <StudentDistances
          student={student}
          schools={driver?.schools}
          journeys={journeys}
          position={position}
          status={positionStatus}
          showNote
        />
        {positionStatus !== "ready" && positionStatus !== "loading" ? (
          <Pressable
            style={({ pressed }) => [
              styles.distanceButton,
              pressed && styles.pressed,
            ]}
            onPress={enable}
          >
            <Text style={styles.distanceButtonText}>
              {positionStatus === "denied"
                ? "Allow location to see distances"
                : "Turn on GPS, then tap to try again"}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Text style={styles.sectionTitle}>Journey Progress</Text>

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
                  {formatJourneyDate(today)}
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

      {history.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Journey History</Text>
          <View style={styles.detailsCard}>
            {history.map((journey, index, list) => (
              <View
                key={journey.id}
                style={[
                  styles.detailRow,
                  index === list.length - 1 && styles.detailRowLast,
                ]}
              >
                <View>
                  <Text style={styles.detailLabel}>
                    {formatJourneyDate(journey.journey_date)} ·{" "}
                    {journey.direction === PICKUP
                      ? "Home → School"
                      : "School → Home"}
                  </Text>
                  <Text style={styles.detailValue}>
                    {journeyHistoryLabel(journey, today)}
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
          <View>
            <Text style={styles.detailLabel}>Parent name</Text>
            <Text style={styles.detailValue}>
              {student.parentName || "Not provided"}
            </Text>
          </View>
        </View>
        <View style={[styles.detailRow, styles.detailRowLast]}>
          <View>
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

      <Pressable
        style={({ pressed }) => [
          styles.endButton,
          (pressed || ending) && styles.pressed,
        ]}
        onPress={endService}
        disabled={ending}
      >
        <FontAwesome name="ban" size={15} color={Colors.danger} />
        <Text style={styles.endButtonText}>
          {ending ? "Ending…" : "End Transport Service"}
        </Text>
      </Pressable>

      <View style={styles.bottomSpace} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  distanceCard: {
    marginBottom: 24,
    paddingVertical: 12,
  },
  distanceButton: {
    alignSelf: "flex-start",
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
    marginTop: 8,
  },
  distanceButtonText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: "700",
  },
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
    textAlign: "center",
    color: Colors.ink,
    fontSize: 21,
    fontWeight: "800",
    marginTop: 14,
    letterSpacing: -0.2,
  },
  studentClass: {
    textAlign: "center",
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
  endButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 15,
    marginTop: 20,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.danger,
    backgroundColor: Colors.surface,
  },
  endButtonText: {
    color: Colors.danger,
    fontWeight: "700",
    fontSize: 14,
  },
  bottomSpace: {
    height: 30,
  },
});
