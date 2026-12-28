import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import VanMap, { Marker, UrlTile } from "../../../components/VanMap";
import Header from "../../../components/Header";
import { supabase } from "../../../lib/supabase";
import { useParent } from "../../../hooks/useParent";
import { Colors, Radius, Shadows } from "../../../constants/design";

const REFRESH_MS = 30000; // driver pushes every 5 min; 30s poll is plenty
const STALE_MINUTES = 5;

function formatUpdatedAt(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function isStale(iso) {
  if (!iso) return true;
  return Date.now() - new Date(iso).getTime() > STALE_MINUTES * 60 * 1000;
}

export default function TrackDriver() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { getChildById } = useParent();
  const mapRef = useRef(null);

  const child = getChildById(id);

  const [location, setLocation] = useState(null);
  const [schoolCoords, setSchoolCoords] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch this child's assigned driver's latest location only.
  // RLS guarantees we can only ever read drivers of our own children.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      const driverId = child?.driverId;
      const { data, error } = driverId
        ? await supabase
            .from("driver_locations")
            .select("latitude, longitude, updated_at")
            .eq("driver_id", driverId)
            .maybeSingle()
        : { data: null, error: null };

      if (cancelled) return;

      if (error) {
        console.warn("Could not load driver location:", error.message);
      } else {
        setLocation(data || null);
      }
      setLoading(false);
    }

    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [child?.driverId]);

  // Fetch school coordinates for this child's school (if stored).
  useEffect(() => {
    let cancelled = false;

    async function load() {
      const schoolId = child?.schoolId;
      const { data } = schoolId
        ? await supabase
            .from("schools")
            .select("latitude, longitude")
            .eq("id", schoolId)
            .maybeSingle()
        : { data: null };

      if (!cancelled) setSchoolCoords(data || null);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [child?.schoolId]);

  // Frame the map around whatever markers exist.
  useEffect(() => {
    const points = [];
    if (location) {
      points.push({
        latitude: location.latitude,
        longitude: location.longitude,
      });
    }
    if (child?.pickupLatitude != null && child?.pickupLongitude != null) {
      points.push({
        latitude: child.pickupLatitude,
        longitude: child.pickupLongitude,
      });
    }
    if (
      schoolCoords?.latitude != null &&
      schoolCoords?.longitude != null
    ) {
      points.push({
        latitude: schoolCoords.latitude,
        longitude: schoolCoords.longitude,
      });
    }

    if (points.length > 0 && mapRef.current) {
      mapRef.current.fitToCoordinates(points, {
        edgePadding: { top: 80, right: 60, bottom: 160, left: 60 },
        animated: true,
      });
    }
  }, [location, child, schoolCoords]);

  if (!child) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>Child not found.</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const hasDriver = Boolean(child.driverId && child.driver);
  const sharing = Boolean(location);
  const stale = sharing && isStale(location?.updated_at);

  const markerPoints = [];
  if (location) {
    markerPoints.push({
      latitude: location.latitude,
      longitude: location.longitude,
    });
  }
  if (child.pickupLatitude != null && child.pickupLongitude != null) {
    markerPoints.push({
      latitude: child.pickupLatitude,
      longitude: child.pickupLongitude,
    });
  }
  if (schoolCoords?.latitude != null && schoolCoords?.longitude != null) {
    markerPoints.push({
      latitude: schoolCoords.latitude,
      longitude: schoolCoords.longitude,
    });
  }
  const hasMapPoints = markerPoints.length > 0;

  const statusText = !hasDriver
    ? "No driver assigned yet"
    : !sharing
      ? "Driver is not sharing location"
      : stale
        ? `Last known · ${formatUpdatedAt(location.updated_at)}`
        : `Live · updated ${formatUpdatedAt(location.updated_at)}`;

  return (
    <View style={styles.container}>
      <View style={styles.headerWrap}>
        <Header title="Track Driver" onBack={() => router.back()} />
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

      <View style={styles.mapWrap}>
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Colors.primaryDark} />
          </View>
        ) : !hasMapPoints ? (
          <View style={styles.loadingBox}>
            <FontAwesome name="map-marker" size={26} color={Colors.muted} />
            <Text style={styles.noPointsText}>
              No location data yet. The map appears once the driver shares
              their trip or pickup/school pins are set.
            </Text>
          </View>
        ) : (
          <VanMap
            ref={mapRef}
            style={styles.map}
            mapType="none"
            initialRegion={{
              ...markerPoints[0],
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            }}
          >
            <UrlTile
              urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              maximumZ={19}
              flipY={false}
            />

            {location ? (
              <Marker
                coordinate={{
                  latitude: location.latitude,
                  longitude: location.longitude,
                }}
                title={child.driver || "Driver"}
                description={child.van ? `Van ${child.van}` : undefined}
              />
            ) : null}

            {child.pickupLatitude != null &&
            child.pickupLongitude != null ? (
              <Marker
                coordinate={{
                  latitude: child.pickupLatitude,
                  longitude: child.pickupLongitude,
                }}
                title={`${child.name}'s pickup`}
                pinColor={Colors.accent}
              />
            ) : null}

            {schoolCoords?.latitude != null &&
            schoolCoords?.longitude != null ? (
              <Marker
                coordinate={{
                  latitude: schoolCoords.latitude,
                  longitude: schoolCoords.longitude,
                }}
                title={child.school || "School"}
                pinColor={Colors.primaryDark}
              />
            ) : null}
          </VanMap>
        )}

        <View style={styles.statusCard}>
          <View style={styles.statusDotWrap}>
            <View
              style={[
                styles.statusDot,
                sharing && !stale
                  ? styles.statusDotLive
                  : styles.statusDotIdle,
              ]}
            />
          </View>
          <View style={styles.statusInfo}>
            <Text style={styles.statusTitle}>
              {child.driver || "Driver"}
              {child.van ? ` · Van ${child.van}` : ""}
            </Text>
            <Text style={styles.statusText}>{statusText}</Text>
          </View>
          {sharing && location ? (
            <Text style={styles.coordsText}>
              {Number(location.latitude).toFixed(5)},{" "}
              {Number(location.longitude).toFixed(5)}
            </Text>
          ) : null}
        </View>
      </View>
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
  mapWrap: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 32,
    gap: 10,
  },
  noPointsText: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  statusCard: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 24,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 11,
    ...Shadows.raised,
  },
  statusDotWrap: {
    width: 10,
    alignItems: "center",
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
  coordsText: {
    color: Colors.primaryDark,
    fontSize: 10.5,
    fontWeight: "700",
  },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  centerText: {
    color: Colors.ink,
    fontSize: 16,
    fontWeight: "600",
  },
  backText: {
    color: Colors.primaryDark,
    marginTop: 15,
    fontWeight: "700",
  },
});
