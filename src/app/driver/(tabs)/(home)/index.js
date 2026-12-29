import { FontAwesome } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import NoticeCard from "../../../../components/NoticeCard";
import StudentDistances from "../../../../components/StudentDistances";
import {
  Colors,
  Radius,
  Shadows,
  Typography,
} from "../../../../constants/design";
import { AuthContext } from "../../../../context/AuthContext";
import { useDriver } from "../../../../hooks/useDriver";
import { useDriverPosition } from "../../../../hooks/useDriverPosition";
import { useLocationSharing } from "../../../../hooks/useLocationSharing";
import { useNotifications } from "../../../../hooks/useNotifications";
import { useParent } from "../../../../hooks/useParent";
import { useTransport } from "../../../../hooks/useTransport";
import { ESTIMATE_NOTE } from "../../../../lib/geo";

const REFRESH_MS = 60 * 1000;

export default function DriverHome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useContext(AuthContext);
  const { driver, students, journeys, refresh } = useDriver();
  const { getDriverRequests } = useTransport();
  const { getDriverChangeRequests } = useParent();
  const { notifyStudentsParents } = useNotifications();
  const { sharing, statusMessage, hasActiveJourney, startTrip, endTrip } =
    useLocationSharing();
  const { position, status: positionStatus, enable } = useDriverPosition();

  useFocusEffect(
    useCallback(() => {
      refresh();
      const timer = setInterval(refresh, REFRESH_MS);
      return () => clearInterval(timer);
    }, [refresh]),
  );

  const requests = driver ? getDriverRequests(driver.id) : [];
  const changeRequests = driver ? getDriverChangeRequests(driver.id) : [];

  const pendingRequests = requests.filter(
    (request) => request.status === "Pending",
  );

  const pendingChangeRequests = changeRequests.filter(
    (request) => request.status === "Pending",
  );

  const totalPendingRequests =
    pendingRequests.length + pendingChangeRequests.length;

  async function sendServiceNotification(title, message) {
    if (!driver || students.length === 0) {
      Alert.alert("No Students", "You have no assigned students.");
      return;
    }

    const sentCount = await notifyStudentsParents(students, {
      title,
      message,
      type: "service",
    });

    if (sentCount === 0) {
      Alert.alert(
        "Not Sent",
        "The notification could not be sent. Check your connection and try again.",
      );
      return;
    }

    Alert.alert(
      "Notification Sent",
      "Your notification has been sent to the parents of your assigned students.",
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerText}>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.name}>
            {driver ? driver.name : user?.name || "Driver"}
          </Text>
          <Text style={styles.subtitle}>Here is your daily overview.</Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.profileIcon,
            pressed && styles.pressed,
          ]}
          onPress={() => router.navigate("/driver/profile")}
        >
          <FontAwesome name="user" size={20} color={Colors.primaryDark} />
        </Pressable>
      </View>

      {driver ? (
        <View style={styles.vanCard}>
          <View style={styles.vanIcon}>
            <FontAwesome name="bus" size={22} color={Colors.primaryDark} />
          </View>

          <View style={styles.vanInfo}>
            <Text style={styles.vanLabel}>YOUR VAN</Text>
            <Text style={styles.vanName}>{driver.van}</Text>
            <Text style={styles.vanPhone}>{driver.phone}</Text>
          </View>

          <View style={styles.vanStatus}>
            <FontAwesome name="check-circle" size={20} color={Colors.primary} />
            <Text style={styles.vanStatusText}>Active</Text>
          </View>
        </View>
      ) : (
        <View style={styles.warningCard}>
          <View style={styles.warningIcon}>
            <FontAwesome
              name="exclamation-triangle"
              size={18}
              color={Colors.accent}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.warningTitle}>Driver Profile Not Linked</Text>
            <Text style={styles.warningText}>
              Your account phone number must match an available driver’s phone
              number.
            </Text>
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>Overview</Text>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <FontAwesome name="users" size={18} color={Colors.primaryDark} />
          </View>
          <Text style={styles.statNumber}>{students.length}</Text>
          <Text style={styles.statLabel}>Total Students</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, styles.statIconAmber]}>
            <FontAwesome name="envelope" size={17} color={Colors.accent} />
          </View>
          <Text style={styles.statNumber}>{totalPendingRequests}</Text>
          <Text style={styles.statLabel}>Pending Requests</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Service Updates</Text>

      <View style={styles.serviceGrid}>
        <Pressable
          style={({ pressed }) => [
            styles.serviceButton,
            styles.serviceStart,
            pressed && styles.pressed,
          ]}
          onPress={() =>
            sendServiceNotification(
              "Service Started",
              "The van service has started for today.",
            )
          }
        >
          <FontAwesome name="play-circle" size={20} color={Colors.surface} />
          <Text style={styles.serviceButtonText}>Start Service</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.serviceButton,
            styles.serviceLate,
            pressed && styles.pressed,
          ]}
          onPress={() =>
            sendServiceNotification(
              "Running Late",
              "Your child's van is running late. We apologize for the inconvenience.",
            )
          }
        >
          <FontAwesome name="clock-o" size={20} color={Colors.surface} />
          <Text style={styles.serviceButtonText}>Running Late</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.serviceButton,
            styles.serviceEnd,
            pressed && styles.pressed,
          ]}
          onPress={() =>
            sendServiceNotification(
              "Service Ended",
              "The van service has ended for today.",
            )
          }
        >
          <FontAwesome name="stop-circle" size={20} color={Colors.surface} />
          <Text style={styles.serviceButtonText}>End Service</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Live Location Sharing</Text>

      {hasActiveJourney && !sharing ? (
        <NoticeCard
          title="A journey is active but your location is off"
          text="Parents cannot see the van and will not get arrival alerts."
          actionLabel="Start Trip"
          onPress={startTrip}
        />
      ) : null}

      <View style={styles.locationCard}>
        <View style={styles.locationIconWrap}>
          <FontAwesome
            name={sharing ? "location-arrow" : "map-marker"}
            size={18}
            color={sharing ? Colors.surface : Colors.primaryDark}
          />
        </View>

        <View style={styles.locationInfo}>
          <Text style={styles.locationTitle}>
            {sharing ? "Trip in progress" : "Share your trip"}
          </Text>
          <Text style={styles.locationSubtitle}>
            {statusMessage ||
              (sharing
                ? "Parents can see your live location."
                : "Start sharing so parents can track your van.")}
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.locationButton,
            sharing ? styles.locationButtonEnd : styles.locationButtonStart,
            pressed && styles.pressed,
          ]}
          onPress={sharing ? endTrip : startTrip}
        >
          <FontAwesome
            name={sharing ? "stop" : "play"}
            size={13}
            color={Colors.surface}
          />
          <Text style={styles.locationButtonText}>
            {sharing ? "End Trip" : "Start Trip"}
          </Text>
        </Pressable>
      </View>

      {students.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Distance to Stops</Text>
          <View style={styles.distanceCard}>
            {students.map((student, index) => (
              <Pressable
                key={student.id}
                style={({ pressed }) => [
                  index > 0 && styles.distanceStudent,
                  pressed && styles.pressed,
                ]}
                onPress={() => router.navigate(`/driver/student/${student.id}`)}
              >
                <Text style={styles.distanceName}>{student.name}</Text>
                <StudentDistances
                  student={student}
                  schools={driver?.schools}
                  journeys={journeys}
                  position={position}
                  status={positionStatus}
                />
              </Pressable>
            ))}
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
            <Text style={styles.distanceNote}>{ESTIMATE_NOTE}</Text>
          </View>
        </>
      ) : null}

      <Text style={styles.sectionTitle}>Quick Actions</Text>

      <Pressable
        style={({ pressed }) => [
          styles.actionCard,
          pressed && styles.cardPressed,
        ]}
        onPress={() => router.navigate("/driver/requests")}
      >
        <View style={styles.actionIcon}>
          <FontAwesome name="user-plus" size={19} color={Colors.primaryDark} />
        </View>

        <View style={styles.actionInfo}>
          <Text style={styles.actionTitle}>Student Requests</Text>
          <Text style={styles.actionSubtitle}>
            Review and manage parent requests
            {totalPendingRequests > 0
              ? ` · ${totalPendingRequests} pending`
              : ""}
          </Text>
        </View>

        <View style={styles.actionChevron}>
          <FontAwesome
            name="angle-right"
            size={15}
            color={Colors.primaryDark}
          />
        </View>
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.actionCard,
          pressed && styles.cardPressed,
        ]}
        onPress={() => router.navigate("/driver/students")}
      >
        <View style={[styles.actionIcon, styles.actionIconAmber]}>
          <FontAwesome name="users" size={19} color={Colors.accent} />
        </View>

        <View style={styles.actionInfo}>
          <Text style={styles.actionTitle}>My Students</Text>
          <Text style={styles.actionSubtitle}>View your assigned students</Text>
        </View>

        <View style={styles.actionChevron}>
          <FontAwesome
            name="angle-right"
            size={15}
            color={Colors.primaryDark}
          />
        </View>
      </Pressable>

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
    paddingBottom: 24,
  },
  headerText: {
    flex: 1,
  },
  header: {
    gap: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 22,
  },
  greeting: {
    ...Typography.caption,
    fontSize: 14,
    fontWeight: "500",
  },
  name: {
    fontSize: 26,
    fontWeight: "800",
    color: Colors.ink,
    marginTop: 3,
    letterSpacing: -0.3,
  },
  subtitle: {
    ...Typography.caption,
    fontSize: 12.5,
    marginTop: 5,
  },
  profileIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  pressed: {
    opacity: 0.8,
  },
  cardPressed: {
    transform: [{ scale: 0.985 }],
  },
  vanCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 26,
    ...Shadows.card,
  },
  vanIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  vanInfo: {
    flex: 1,
    marginLeft: 14,
  },
  vanLabel: {
    color: Colors.faint,
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 1,
  },
  vanName: {
    color: Colors.ink,
    fontWeight: "800",
    fontSize: 17,
    marginTop: 4,
    letterSpacing: -0.1,
  },
  vanPhone: {
    color: Colors.muted,
    fontSize: 12.5,
    marginTop: 4,
  },
  vanStatus: {
    alignItems: "center",
    gap: 4,
  },
  vanStatusText: {
    color: Colors.primaryDark,
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  warningCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginBottom: 26,
    ...Shadows.card,
  },
  warningIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  warningTitle: {
    color: Colors.ink,
    fontWeight: "800",
    fontSize: 14.5,
  },
  warningText: {
    color: Colors.muted,
    fontSize: 12.5,
    marginTop: 4,
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.ink,
    marginBottom: 14,
    letterSpacing: -0.2,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 28,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    ...Shadows.card,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  statIconAmber: {
    backgroundColor: Colors.accentSoft,
  },
  statNumber: {
    color: Colors.ink,
    fontSize: 27,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  statLabel: {
    color: Colors.muted,
    fontSize: 12,
    marginTop: 4,
    fontWeight: "500",
  },
  serviceGrid: {
    gap: 10,
    marginBottom: 28,
  },
  serviceButton: {
    borderRadius: Radius.md,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  serviceStart: {
    backgroundColor: Colors.primary,
  },
  serviceLate: {
    backgroundColor: Colors.accent,
  },
  serviceEnd: {
    backgroundColor: Colors.danger,
  },
  serviceButtonText: {
    color: Colors.surface,
    fontSize: 14,
    fontWeight: "700",
  },
  locationCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 28,
    ...Shadows.card,
  },
  locationIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  locationInfo: {
    flex: 1,
  },
  locationTitle: {
    color: Colors.ink,
    fontSize: 14.5,
    fontWeight: "700",
  },
  locationSubtitle: {
    color: Colors.muted,
    fontSize: 11.5,
    marginTop: 3,
    lineHeight: 16,
  },
  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  locationButtonStart: {
    backgroundColor: Colors.primary,
  },
  locationButtonEnd: {
    backgroundColor: Colors.danger,
  },
  locationButtonText: {
    color: Colors.surface,
    fontSize: 12.5,
    fontWeight: "700",
  },
  distanceCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    marginBottom: 28,
    ...Shadows.card,
  },
  distanceStudent: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderSoft,
    marginTop: 9,
    paddingTop: 11,
  },
  distanceName: {
    color: Colors.ink,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 2,
  },
  distanceButton: {
    alignSelf: "flex-start",
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
    marginTop: 10,
  },
  distanceButtonText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: "700",
  },
  distanceNote: {
    color: Colors.faint,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 9,
  },
  actionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    ...Shadows.card,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  actionIconAmber: {
    backgroundColor: Colors.accentSoft,
  },
  actionInfo: {
    flex: 1,
    marginLeft: 13,
  },
  actionTitle: {
    color: Colors.ink,
    fontSize: 14.5,
    fontWeight: "700",
  },
  actionSubtitle: {
    color: Colors.muted,
    fontSize: 11.5,
    marginTop: 4,
    lineHeight: 16,
  },
  actionChevron: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomSpace: {
    height: 110,
  },
});
