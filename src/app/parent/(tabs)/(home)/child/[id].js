import { FontAwesome } from "@expo/vector-icons";
import { Image } from "expo-image";
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { useCallback, useContext, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import ChildAvatar from "../../../../../components/ChildAvatar";
import { AuthContext } from "../../../../../context/AuthContext";
import DistanceRow from "../../../../../components/DistanceRow";
import Header from "../../../../../components/Header";
import MissingScreen from "../../../../../components/MissingScreen";
import NoticeCard from "../../../../../components/NoticeCard";
import PeerIdentityCard from "../../../../../components/PeerIdentityCard";
import { useChildDistances } from "../../../../../hooks/useChildDistances";
import { useParent } from "../../../../../hooks/useParent";
import { useToday } from "../../../../../hooks/useToday";
import { journeyDestination } from "../../../../../lib/arrivalAlerts";
import { ESTIMATE_NOTE } from "../../../../../lib/geo";
import { pickImage, uploadImage } from "../../../../../lib/storage";
import {
  DROP,
  PICKUP,
  formatJourneyDate,
  formatJourneyTime,
  formatTimeAgo,
  isJourneyCompleted,
  journeyHistoryLabel,
  journeyStageLabel,
} from "../../../../../lib/journey";
import { goBack } from "../../../../../lib/goBack";
import { confirmEndService } from "../../../../../lib/transportService";
import { Colors, Radius, Shadows } from "../../../../../constants/design";

export default function ChildDetails() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const {
    getChildById,
    getChildJourneys,
    loaded,
    refresh,
    updateChildAvatar,
  } = useParent();
  const { user } = useContext(AuthContext);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [ending, setEnding] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const child = getChildById(id);
  const tracked = useMemo(() => (child ? [child] : []), [child]);
  const { byChild } = useChildDistances(tracked);
  const childJourneys = child ? getChildJourneys(child.id) : [];
  const today = useToday();

  if (!child) {
    return (
      <MissingScreen
        title="Journey Details"
        loading={!loaded}
        message="Child details not found."
      />
    );
  }

  function todayJourney(direction) {
    return (
      childJourneys.find(
        (journey) =>
          journey.direction === direction && journey.journey_date === today,
      ) || null
    );
  }

  const {
    location,
    stale,
    journey: currentJourney,
    school,
    toHome,
    toSchool,
    homeToSchool,
    checkedAt,
  } = byChild[child.id];
  const next = journeyDestination(currentJourney);
  const pickupMissing = child.pickupLatitude == null;
  const schoolMissing = !school || school.latitude == null;
  const vanMissing = location ? "Not available" : "Van is not sharing";
  const pickupJourney = todayJourney(PICKUP);
  const dropJourney = todayJourney(DROP);

  function openLocationPicker() {
    router.navigate({
      pathname: "/location-picker",
      params: { mode: "child", childId: child.id },
    });
  }

  function endService() {
    confirmEndService({
      childId: child.id,
      message: `${child.driver} will no longer transport ${child.name} or see their details. No new monthly fees will be created. Past fees and journeys are kept.`,
      onStart: () => setEnding(true),
      onEnd: (ended) => {
        setEnding(false);
        if (ended) refresh();
      },
    });
  }

  async function changeChildPhoto() {
    const asset = await pickImage(false);
    if (!asset || !user?.id) return;

    setPhotoUploading(true);
    try {
      const path = `${user.id}/${child.id}/avatar.jpg`;
      await uploadImage("child-photos", path, asset);
      await updateChildAvatar(child.id, path);
      Alert.alert("Saved", "Child photo has been updated.");
    } catch {
      Alert.alert("Upload Failed", "Could not upload the photo. Try again.");
    } finally {
      setPhotoUploading(false);
    }
  }
  const history = childJourneys
    .filter((journey) => journey.journey_date < today)
    .slice(0, 6);

  const statusColor =
    child.status === "Arrived at school" ||
    child.status === "Arrived home"
      ? Colors.primary
      : child.status === "Absent"
        ? Colors.danger
        : Colors.muted;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Header title="Journey Details" onBack={goBack} />

      <View style={styles.profileCard}>
        <Pressable
          style={({ pressed }) => [
            styles.avatarPressable,
            pressed && styles.pressed,
          ]}
          onPress={changeChildPhoto}
          disabled={photoUploading}
        >
          {photoUploading ? (
            <View style={[styles.avatar, styles.avatarUploading]}>
              <ActivityIndicator color={Colors.primaryDark} />
            </View>
          ) : (
            <View style={styles.avatar}>
              <ChildAvatar
                path={child.avatarPath}
                size={68}
                iconSize={28}
              />
            </View>
          )}
          <View style={styles.avatarBadge}>
            <FontAwesome name="camera" size={10} color={Colors.surface} />
          </View>
        </Pressable>
        <Text style={styles.childName}>{child.name}</Text>
        <Text style={styles.school}>{child.school}</Text>
        <Text style={styles.className}>{child.className}</Text>
        <Text style={styles.photoHint}>Tap photo to change</Text>
        <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
          <Text style={styles.statusText}>{child.status}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Today&apos;s Journeys</Text>

      {[PICKUP, DROP].map((direction) => {
        const journey =
          direction === PICKUP ? pickupJourney : dropJourney;
        const completed = isJourneyCompleted(journey);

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
              <View
                style={[
                  styles.journeyBadge,
                  completed
                    ? styles.journeyBadgeDone
                    : styles.journeyBadgePending,
                ]}
              >
                <Text
                  style={[
                    styles.journeyBadgeText,
                    completed
                      ? styles.journeyBadgeTextDone
                      : styles.journeyBadgeTextPending,
                  ]}
                >
                  {journey
                    ? completed
                      ? "Completed"
                      : "In progress"
                    : "Not started"}
                </Text>
              </View>
            </View>

            <Text style={styles.journeyStage}>
              {journeyStageLabel(journey)}
            </Text>
            {journey?.updated_at ? (
              <Text style={styles.journeyUpdated}>
                Last update {formatJourneyTime(journey.updated_at)}
              </Text>
            ) : (
              <Text style={styles.journeyUpdated}>
                Waiting for the driver to start.
              </Text>
            )}
          </View>
        );
      })}

      {history.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Journey History</Text>
          <View style={styles.card}>
            {history.map((journey, index) => (
              <View
                key={journey.id}
                style={[
                  styles.infoRow,
                  index === history.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <View style={styles.infoIcon}>
                  <FontAwesome
                    name={
                      journey.direction === PICKUP ? "sign-in" : "sign-out"
                    }
                    size={14}
                    color={Colors.primaryDark}
                  />
                </View>
                <View style={styles.infoText}>
                  <Text style={styles.infoLabel}>
                    {formatJourneyDate(journey.journey_date)} ·{" "}
                    {journey.direction === PICKUP
                      ? "Home → School"
                      : "School → Home"}
                  </Text>
                  <Text style={styles.infoValue}>
                    {journeyHistoryLabel(journey, today)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </>
      ) : null}

      <Text style={styles.sectionTitle}>Journey Information</Text>

      <View style={styles.card}>
        <DistanceRow
          icon="road"
          label="Home to school"
          value={homeToSchool}
          missing={
            pickupMissing
              ? "Pickup location not set"
              : schoolMissing
                ? "School location not set"
                : "Not available"
          }
        />
        <DistanceRow
          icon="home"
          label={next === "home" ? "Van's next stop: home" : "Van to home / pickup"}
          highlight={next === "home"}
          value={toHome}
          missing={pickupMissing ? "Pickup location not set" : vanMissing}
          showEta={!stale}
        />
        <DistanceRow
          icon="graduation-cap"
          label={next === "school" ? "Van's next stop: school" : "Van to school"}
          highlight={next === "school"}
          value={toSchool}
          missing={
            location && schoolMissing ? "School location not set" : vanMissing
          }
          showEta={!stale}
        />
        <Text style={styles.estimateNote}>{ESTIMATE_NOTE}</Text>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="clock-o" size={16} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Pickup time</Text>
            <Text style={styles.infoValue}>
              {child.pickupTime || "Not provided"}
            </Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome
              name="flag-checkered"
              size={15}
              color={Colors.primaryDark}
            />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Drop-off time</Text>
            <Text style={styles.infoValue}>
              {child.arrivalTime || "Not provided"}
            </Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="refresh" size={15} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Van location updated</Text>
            <Text style={styles.infoValue}>
              {location
                ? `${formatTimeAgo(location.updated_at, checkedAt)}${stale ? " (old position)" : ""}`
                : "Van is not sharing"}
            </Text>
          </View>
        </View>
      </View>

      {pickupMissing ? (
        <NoticeCard
          title="Pickup location is not set"
          text="Set it to see distances and to be alerted when the van is about 5 minutes away."
          actionLabel="Set Location"
          onPress={openLocationPicker}
        />
      ) : null}

      <Text style={styles.sectionTitle}>Pickup Location Pin</Text>

      <View style={styles.card}>
        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="map-marker" size={16} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Home pickup point</Text>
            <Text style={styles.infoValue}>
              {child.pickupLatitude != null && child.pickupLongitude != null
                ? `${Number(child.pickupLatitude).toFixed(5)}, ${Number(child.pickupLongitude).toFixed(5)}`
                : "Not set — needed for arrival alerts"}
            </Text>
          </View>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.mapPickButton,
            pressed && styles.pressed,
          ]}
          onPress={openLocationPicker}
        >
          <FontAwesome name="map" size={15} color={Colors.surface} />
          <Text style={styles.mapPickButtonText}>
            {child.pickupLatitude != null ? "Update Location" : "Set Location"}
          </Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Driver Identity</Text>

      <PeerIdentityCard
        targetUserId={child.driverUserId}
        title="Driver CNIC"
        subtitle="Shown only because this driver is assigned to your child."
      />

      <Text style={styles.sectionTitle}>Driver Information</Text>

      <View style={styles.card}>
        <View style={styles.infoRow}>
          {child.driverAvatar ? (
            <Image
              source={{ uri: child.driverAvatar }}
              style={styles.driverAvatar}
              contentFit="cover"
            />
          ) : (
            <View style={styles.infoIcon}>
              <FontAwesome
                name="user-circle"
                size={19}
                color={Colors.primaryDark}
              />
            </View>
          )}
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Driver name</Text>
            <Text style={styles.infoValue}>
              {child.driver || "No driver assigned"}
            </Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="phone" size={16} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Contact number</Text>
            <Text style={styles.infoValue}>{child.phone || "—"}</Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="bus" size={16} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Van number</Text>
            <Text style={styles.infoValue}>{child.van || "—"}</Text>
          </View>
        </View>
      </View>

      {child.driverId ? (
        <>
          <Pressable
            style={({ pressed }) => [
              styles.trackButton,
              pressed && styles.pressed,
            ]}
            onPress={() => router.navigate(`/parent/track/${child.id}`)}
          >
            <FontAwesome name="location-arrow" size={15} color={Colors.surface} />
            <Text style={styles.trackButtonText}>Track Driver</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.absenceButton,
              pressed && styles.pressed,
            ]}
            onPress={() =>
              router.navigate({
                pathname: "/parent/absence",
                params: { childId: child.id },
              })
            }
          >
            <FontAwesome name="calendar-times-o" size={16} color={Colors.surface} />
            <Text style={styles.absenceButtonText}>Report Absence</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.changeDriverButton,
              pressed && styles.pressed,
            ]}
            onPress={() => router.navigate(`/parent/change-driver/${child.id}`)}
          >
            <FontAwesome name="exchange" size={15} color={Colors.ink} />
            <Text style={styles.changeDriverText}>Change Driver</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.changeDriverButton,
              styles.endServiceButton,
              (pressed || ending) && styles.pressed,
            ]}
            onPress={endService}
            disabled={ending}
          >
            <FontAwesome name="ban" size={15} color={Colors.danger} />
            <Text style={styles.endServiceText}>
              {ending ? "Ending…" : "End Transport Service"}
            </Text>
          </Pressable>
        </>
      ) : (
        <NoticeCard
          title="No active transport service"
          text="Past journeys and fee records are kept. Choose a driver to start again."
          actionLabel="Find Drivers"
          onPress={() => router.navigate("/parent/find-drivers")}
        />
      )}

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
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    paddingVertical: 26,
    paddingHorizontal: 20,
    marginBottom: 26,
    ...Shadows.card,
  },
  avatarPressable: {
    position: "relative",
    marginBottom: 4,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 22,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarUploading: {
    backgroundColor: Colors.primarySoft,
    borderRadius: 22,
  },
  avatarBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primaryDark,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  photoHint: {
    color: Colors.faint,
    fontSize: 10.5,
    fontWeight: "600",
    marginTop: 8,
    letterSpacing: 0.2,
  },
  childName: {
    textAlign: "center",
    fontSize: 21,
    fontWeight: "800",
    color: Colors.ink,
    marginTop: 13,
    letterSpacing: -0.2,
  },
  school: {
    textAlign: "center",
    fontSize: 13,
    color: Colors.muted,
    marginTop: 5,
  },
  className: {
    textAlign: "center",
    fontSize: 12,
    color: Colors.faint,
    marginTop: 3,
  },
  statusBadge: {
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    marginTop: 14,
  },
  statusText: {
    color: Colors.surface,
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.ink,
    marginBottom: 12,
    letterSpacing: -0.1,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 22,
    ...Shadows.card,
  },
  journeyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 14,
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
  journeyBadge: {
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  journeyBadgeDone: {
    backgroundColor: Colors.primary,
  },
  journeyBadgePending: {
    backgroundColor: Colors.accentSoft,
  },
  journeyBadgeText: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  journeyBadgeTextDone: {
    color: Colors.surface,
  },
  journeyBadgeTextPending: {
    color: Colors.accent,
  },
  journeyStage: {
    color: Colors.ink,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 12,
  },
  journeyUpdated: {
    color: Colors.muted,
    fontSize: 11.5,
    marginTop: 4,
  },
  driverAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 42,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
  },
  infoLabel: {
    fontSize: 11,
    color: Colors.muted,
    fontWeight: "500",
  },
  infoValue: {
    fontSize: 13.5,
    color: Colors.ink,
    fontWeight: "700",
    marginTop: 3,
  },
  estimateNote: {
    color: Colors.faint,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 6,
  },
  infoDivider: {
    height: 1,
    backgroundColor: Colors.borderSoft,
    marginVertical: 9,
  },
  pressed: {
    opacity: 0.85,
  },
  mapPickButton: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.md,
    padding: 13,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    marginTop: 14,
  },
  mapPickButtonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 13.5,
  },
  trackButton: {
    backgroundColor: Colors.primaryDark,
    padding: 15,
    borderRadius: Radius.md,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  trackButtonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14.5,
  },
  absenceButton: {
    backgroundColor: Colors.danger,
    padding: 16,
    borderRadius: Radius.md,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  absenceButtonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14.5,
  },
  changeDriverButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 15,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  changeDriverText: {
    color: Colors.ink,
    fontWeight: "700",
    fontSize: 14,
  },
  endServiceButton: {
    borderColor: Colors.danger,
    marginTop: 12,
  },
  endServiceText: {
    color: Colors.danger,
    fontWeight: "700",
    fontSize: 14,
  },
  bottomSpace: {
    height: 30,
  },
});
