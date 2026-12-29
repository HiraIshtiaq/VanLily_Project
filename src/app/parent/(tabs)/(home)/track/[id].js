import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import DistanceRow from "../../../../../components/DistanceRow";
import Header from "../../../../../components/Header";
import MissingScreen from "../../../../../components/MissingScreen";
import VanMap from "../../../../../components/VanMap";
import { Colors, Radius, Shadows } from "../../../../../constants/design";
import { useChildDistances } from "../../../../../hooks/useChildDistances";
import { useParent } from "../../../../../hooks/useParent";
import { journeyDestination } from "../../../../../lib/arrivalAlerts";
import { ESTIMATE_NOTE, isValidCoord } from "../../../../../lib/geo";
import { goBack } from "../../../../../lib/goBack";
import { formatTimeAgo, journeyStageLabel } from "../../../../../lib/journey";

export default function TrackDriver() {
  const { id } = useLocalSearchParams();
  const { getChildById, loaded } = useParent();

  const [showMap, setShowMap] = useState(false);

  const child = getChildById(id);

  const tracked = useMemo(() => (child ? [child] : []), [child]);
  const { loading, byChild } = useChildDistances(tracked);

  if (!child) {
    return (
      <MissingScreen
        title="Track Driver"
        loading={!loaded}
        message="Child not found."
      />
    );
  }

  const hasDriver = Boolean(child.driverId && child.driver);
  const {
    location,
    school,
    stale,
    journey,
    toHome,
    toSchool,
    homeToSchool,
    checkedAt,
  } = byChild[child.id];
  const next = journeyDestination(journey);
  const pickupMissing = child.pickupLatitude == null;
  const schoolMissing = !school || school.latitude == null;
  const vanMissing = location ? "Not available" : "Van is not sharing";
  const sharing = Boolean(location);

  const markers = [
    { ...location, color: Colors.ink, label: child.van || "Van" },
    {
      latitude: child.pickupLatitude,
      longitude: child.pickupLongitude,
      color: Colors.accent,
      label: "Home",
    },
    {
      latitude: school?.latitude,
      longitude: school?.longitude,
      color: Colors.primaryDark,
      label: "School",
    },
  ]
    .filter(isValidCoord)
    .map(({ latitude, longitude, color, label }) => ({
      latitude,
      longitude,
      color,
      label,
    }));

  const statusText = !hasDriver
    ? "No driver assigned yet"
    : !sharing
      ? "Driver is not sharing location"
      : stale
        ? `Old position — last updated ${formatTimeAgo(location.updated_at, checkedAt)}`
        : `Updated ${formatTimeAgo(location.updated_at, checkedAt)}`;

  return (
    <View style={styles.container}>
      <View style={styles.headerWrap}>
        <Header title="Track Driver" onBack={goBack} />
      </View>

      <View style={styles.childBar}>
        <View style={styles.childIcon}>
          <FontAwesome name="child" size={16} color={Colors.primaryDark} />
        </View>
        <View style={styles.childInfo}>
          <Text style={styles.childName}>{child.name}</Text>
          <Text style={styles.childMeta}>
            {child.school} · {child.className}
          </Text>
        </View>
        <View style={styles.driverPill}>
          <FontAwesome name="bus" size={12} color={Colors.accent} />
          <Text style={styles.driverPillText}>
            {child.van || child.driver || "No van"}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={Colors.primaryDark} />
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.statusCard}>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusDot,
                  sharing && !stale
                    ? styles.statusDotLive
                    : styles.statusDotIdle,
                ]}
              />
              <View style={styles.statusInfo}>
                <Text style={styles.statusTitle}>
                  {child.driver || "Driver"}
                  {child.van ? ` · Van ${child.van}` : ""}
                </Text>
                <Text style={styles.statusText}>{statusText}</Text>
                {journey ? (
                  <Text style={styles.statusText}>
                    {journeyStageLabel(journey)}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.divider} />

            <DistanceRow
              icon="home"
              label={
                next === "home" ? "Next stop: home" : "Van to home / pickup"
              }
              highlight={next === "home"}
              value={toHome}
              missing={pickupMissing ? "Pickup location not set" : vanMissing}
              showEta={!stale}
            />
            <DistanceRow
              icon="graduation-cap"
              label={next === "school" ? "Next stop: school" : "Van to school"}
              highlight={next === "school"}
              value={toSchool}
              missing={
                location && schoolMissing
                  ? "School location not set"
                  : vanMissing
              }
              showEta={!stale}
            />
            <DistanceRow
              icon="road"
              label="Home to school"
              value={homeToSchool}
              missing={
                pickupMissing
                  ? "Pickup location not set"
                  : "School location not set"
              }
            />
            <Text style={styles.note}>
              {ESTIMATE_NOTE} The driver&apos;s phone sends a new position about
              every 5 minutes.
            </Text>
          </View>

          {markers.length > 0 ? (
            <Pressable
              style={({ pressed }) => [
                styles.mapButton,
                pressed && styles.pressed,
              ]}
              onPress={() => setShowMap((value) => !value)}
            >
              <FontAwesome name="map-o" size={14} color={Colors.surface} />
              <Text style={styles.mapButtonText}>
                {showMap ? "Hide Map" : "Show Map"}
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>
      )}

      {!loading && showMap && markers.length > 0 ? (
        <VanMap
          style={styles.map}
          markers={markers}
          frameKey={markers.map((item) => item.label).join()}
        />
      ) : null}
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
  childBar: {
    flexWrap: "wrap",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 11,
  },
  childIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  childInfo: {
    minWidth: 130,
    flex: 1,
  },
  childName: {
    color: Colors.ink,
    fontSize: 14.5,
    fontWeight: "700",
  },
  childMeta: {
    color: Colors.muted,
    fontSize: 11.5,
    marginTop: 2,
  },
  driverPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  driverPillText: {
    color: Colors.accent,
    fontSize: 11,
    fontWeight: "800",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  map: {
    flex: 1.2,
  },
  mapButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.md,
    padding: 14,
    marginTop: 14,
  },
  mapButtonText: {
    color: Colors.surface,
    fontSize: 14,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.85,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSoft,
    marginVertical: 10,
  },
  note: {
    color: Colors.faint,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 8,
  },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 32,
    gap: 10,
  },
  statusCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    ...Shadows.card,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusDotLive: {
    backgroundColor: Colors.primary,
  },
  statusDotIdle: {
    backgroundColor: Colors.faint,
  },
  statusInfo: {
    flex: 1,
  },
  statusTitle: {
    color: Colors.ink,
    fontSize: 13.5,
    fontWeight: "700",
  },
  statusText: {
    color: Colors.muted,
    fontSize: 11.5,
    marginTop: 3,
  },
});
