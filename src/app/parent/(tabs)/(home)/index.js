import { FontAwesome } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ChildAvatar from "../../../../components/ChildAvatar";
import DistanceRow from "../../../../components/DistanceRow";
import NoticeCard from "../../../../components/NoticeCard";
import {
  Colors,
  Radius,
  Shadows,
  Typography,
} from "../../../../constants/design";
import { AuthContext } from "../../../../context/AuthContext";
import { useChildDistances } from "../../../../hooks/useChildDistances";
import { useParent } from "../../../../hooks/useParent";
import { journeyDestination } from "../../../../lib/arrivalAlerts";
import {
  ESTIMATE_NOTE,
  formatDistance,
  formatMinutes,
} from "../../../../lib/geo";
import { formatTimeAgo, journeyStageLabel } from "../../../../lib/journey";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning,";
  return hour < 17 ? "Good Afternoon," : "Good Evening,";
}

export default function ParentDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useContext(AuthContext);
  const { childrenList, refresh } = useParent();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  const { byChild } = useChildDistances(childrenList);
  const getStatusColor = (status) => {
    if (status === "Arrived" || status?.startsWith("Arrived"))
      return Colors.primary;
    if (status === "Absent") return Colors.danger;
    if (status === "Approaching" || status === "Driver on the way")
      return Colors.accent;
    return Colors.muted;
  };
  const isPickedUp = (status) => {
    return (
      status === "On the way" ||
      status === "Picked Up" ||
      status === "Arrived" ||
      status === "On the way to school" ||
      status === "On the way home" ||
      (status || "").startsWith("Arrived")
    );
  };
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerText}>
          <Text style={styles.greeting}>{greeting()}</Text>
          <Text style={styles.name}>{user?.name || "Parent"}</Text>
          <Text style={styles.subtitle}>Here is your children’s journey</Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.notificationButton,
            pressed && styles.pressed,
          ]}
          onPress={() => router.navigate("/parent/notification")}
          hitSlop={6}
        >
          <FontAwesome name="bell-o" size={19} color={Colors.ink} />
        </Pressable>
      </View>

      <View style={styles.quickRow}>
        <Pressable
          style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          onPress={() => router.navigate("/parent/find-drivers")}
        >
          <View style={[styles.quickIcon, styles.quickIconSage]}>
            <FontAwesome name="search" size={16} color={Colors.primaryDark} />
          </View>
          <Text style={styles.quickText}>Find Drivers</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          onPress={() => router.navigate("/parent/requests")}
        >
          <View style={[styles.quickIcon, styles.quickIconAmber]}>
            <FontAwesome name="file-text-o" size={16} color={Colors.accent} />
          </View>
          <Text style={styles.quickText}>My Requests</Text>
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your Children</Text>
        <View style={styles.countPill}>
          <Text style={styles.childCount}>
            {childrenList.length}{" "}
            {childrenList.length === 1 ? "Child" : "Children"}
          </Text>
        </View>
      </View>
      {childrenList.map((child) => {
        const pickedUp = isPickedUp(child.status);
        const {
          location,
          stale,
          journey,
          school,
          toHome,
          toSchool,
          homeToSchool,
          checkedAt,
        } = byChild[child.id];
        const pickupMissing = child.pickupLatitude == null;
        const vanMissing = location ? "Not available" : "Van is not sharing";
        const destination = journeyDestination(journey);
        const distance = destination === "school" ? toSchool : toHome;

        return (
          <Pressable
            key={child.id}
            style={({ pressed }) => [
              styles.childCard,
              pressed && styles.cardPressed,
            ]}
            onPress={() => router.navigate(`/parent/child/${child.id}`)}
          >
            <View style={styles.cardHeader}>
              <View style={styles.avatar}>
                <ChildAvatar path={child.avatarPath} size={46} iconSize={19} />
              </View>

              <View style={styles.childInfo}>
                <Text style={styles.childName}>{child.name}</Text>
                <Text style={styles.school}>{child.school}</Text>
                <Text style={styles.className}>{child.className}</Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusColor(child.status) },
                ]}
              >
                <Text style={styles.statusText}>{child.status}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.journeyBox}>
              <View
                style={[
                  styles.journeyIcon,
                  pickedUp ? styles.journeyIconDone : null,
                ]}
              >
                <FontAwesome
                  name={pickedUp ? "bus" : "home"}
                  size={16}
                  color={pickedUp ? Colors.primaryDark : Colors.accent}
                />
              </View>

              <View style={styles.journeyInfo}>
                <Text style={styles.journeyTitle}>
                  {journey
                    ? journeyStageLabel(journey)
                    : "No journey right now"}
                </Text>
                <Text style={styles.journeySubtitle}>
                  {!journey
                    ? "Distance appears during a trip"
                    : distance
                      ? `${formatDistance(distance.km)} left to ${destination}`
                      : location
                        ? "Distance not available"
                        : "The driver is not sharing location"}
                </Text>
              </View>

              <View style={styles.eta}>
                <Text style={styles.etaTime}>
                  {journey && distance && !stale
                    ? `~${formatMinutes(distance.minutes)}`
                    : "—"}
                </Text>
                <Text style={styles.etaLabel}>Estimated</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {pickupMissing ? (
              <NoticeCard
                title="Set the pickup location"
                text="It is needed for distances and for the alert when the van is about 5 minutes away."
                actionLabel="Set Location"
                onPress={() =>
                  router.navigate({
                    pathname: "/location-picker",
                    params: { mode: "child", childId: child.id },
                  })
                }
              />
            ) : null}
            <DistanceRow
              icon="road"
              label="Home to school"
              value={homeToSchool}
              missing={
                pickupMissing
                  ? "Set the pickup location"
                  : school
                    ? "School location not set"
                    : "Not available"
              }
            />
            <DistanceRow
              icon="home"
              label="Van to home / pickup"
              value={toHome}
              missing={pickupMissing ? "Set the pickup location" : vanMissing}
              showEta={!stale}
            />
            <DistanceRow
              icon="graduation-cap"
              label="Van to school"
              value={toSchool}
              missing={
                location && school && school.latitude == null
                  ? "School location not set"
                  : vanMissing
              }
              showEta={!stale}
            />
            {location ? (
              <Text style={[styles.updated, stale && styles.updatedOld]}>
                {stale ? "Old position — last updated " : "Van updated "}
                {formatTimeAgo(location.updated_at, checkedAt)}
              </Text>
            ) : null}

            <View style={styles.divider} />

            <View style={styles.driverRow}>
              <View style={styles.driverInfo}>
                <FontAwesome
                  name="user-circle"
                  size={15}
                  color={Colors.muted}
                />
                <Text style={styles.driverText}>
                  {child.driver || "No driver assigned"}
                </Text>
              </View>

              <View style={styles.vanInfo}>
                <FontAwesome name="bus" size={14} color={Colors.muted} />
                <Text style={styles.driverText}>{child.van || "—"}</Text>
              </View>
            </View>

            <View style={styles.cardFooter}>
              <Text style={styles.detailsText}>View journey details</Text>
              <View style={styles.footerChevron}>
                <FontAwesome
                  name="angle-right"
                  size={16}
                  color={Colors.primaryDark}
                />
              </View>
            </View>
          </Pressable>
        );
      })}
      {childrenList.length > 0 ? (
        <Text style={styles.estimateNote}>{ESTIMATE_NOTE}</Text>
      ) : null}
      {childrenList.length === 0 && (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIcon}>
            <FontAwesome name="users" size={26} color={Colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No children added yet</Text>
          <Text style={styles.emptyText}>
            Find a driver and send a transport request to get started.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.emptyButton,
              pressed && styles.pressed,
            ]}
            onPress={() => router.navigate("/parent/find-drivers")}
          >
            <Text style={styles.emptyButtonText}>Find Drivers</Text>
          </Pressable>
        </View>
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
    paddingBottom: 20,
  },
  headerText: {
    flex: 1,
  },
  header: {
    gap: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 20,
  },
  greeting: {
    fontSize: 14,
    color: Colors.muted,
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
    fontSize: 12.5,
    color: Colors.muted,
    marginTop: 5,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: "center",
    alignItems: "center",
    ...Shadows.card,
  },
  pressed: {
    opacity: 0.8,
  },
  cardPressed: {
    transform: [{ scale: 0.985 }],
  },
  quickRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 26,
  },
  quickCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 14,
    paddingHorizontal: 14,
    ...Shadows.card,
  },
  quickIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  quickIconSage: {
    backgroundColor: Colors.primarySoft,
  },
  quickIconAmber: {
    backgroundColor: Colors.accentSoft,
  },
  quickText: {
    ...Typography.bodyStrong,
    fontSize: 13.5,
    flex: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.2,
  },
  countPill: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  childCount: {
    fontSize: 11.5,
    fontWeight: "700",
    color: Colors.primaryDark,
  },
  childCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 16,
    ...Shadows.card,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  childInfo: {
    flex: 1,
    marginLeft: 12,
  },
  childName: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.ink,
  },
  school: {
    fontSize: 12,
    color: Colors.muted,
    marginTop: 3,
  },
  className: {
    fontSize: 11.5,
    color: Colors.faint,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    marginLeft: 5,
  },
  statusText: {
    color: Colors.surface,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSoft,
    marginVertical: 13,
  },
  journeyBox: {
    flexDirection: "row",
    alignItems: "center",
  },
  journeyIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.accentSoft,
    justifyContent: "center",
    alignItems: "center",
  },
  journeyIconDone: {
    backgroundColor: Colors.primarySoft,
  },
  journeyInfo: {
    flex: 1,
    marginLeft: 11,
  },
  journeyTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.ink,
  },
  journeySubtitle: {
    fontSize: 11.5,
    color: Colors.muted,
    marginTop: 4,
  },
  updated: {
    color: Colors.muted,
    fontSize: 11.5,
    marginTop: 5,
  },
  updatedOld: {
    color: Colors.danger,
    fontWeight: "700",
  },
  estimateNote: {
    color: Colors.faint,
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
  },
  eta: {
    alignItems: "flex-end",
  },
  etaTime: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.primaryDark,
  },
  etaLabel: {
    fontSize: 10,
    color: Colors.faint,
    marginTop: 2,
  },
  driverRow: {
    flexWrap: "wrap",
    gap: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  driverInfo: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  vanInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  driverText: {
    flexShrink: 1,
    fontSize: 11.5,
    color: Colors.muted,
    marginLeft: 7,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 13,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSoft,
  },
  detailsText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: Colors.primaryDark,
  },
  footerChevron: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 34,
    paddingHorizontal: 24,
    alignItems: "center",
    ...Shadows.card,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    color: Colors.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  emptyText: {
    color: Colors.muted,
    fontSize: 12.5,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 7,
  },
  emptyButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: 18,
  },
  emptyButtonText: {
    color: Colors.surface,
    fontSize: 13.5,
    fontWeight: "700",
  },
  bottomSpace: {
    height: 30,
  },
});
