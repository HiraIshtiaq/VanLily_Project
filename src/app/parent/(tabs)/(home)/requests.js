import { FontAwesome } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Header from "../../../../components/Header";
import { AuthContext } from "../../../../context/AuthContext";
import { useParent } from "../../../../hooks/useParent";
import { useTransport } from "../../../../hooks/useTransport";
import { goBack } from "../../../../lib/goBack";
import { Colors, Radius, Shadows } from "../../../../constants/design";

export default function ParentRequests() {
  const router = useRouter();
  const { user } = useContext(AuthContext);

  const { getParentRequests, refresh: refreshJoin } = useTransport();
  const { driverChangeRequests, refresh: refreshChanges } = useParent();

  useFocusEffect(
    useCallback(() => {
      refreshJoin();
      refreshChanges();
    }, [refreshJoin, refreshChanges]),
  );

  const email = user?.email || "";

  const transportRequests = getParentRequests(email);

  const changeRequests = driverChangeRequests
    .filter((request) => request.parentEmail === email)
    .map((request) => ({
      ...request,
      driverName: request.newDriver,
      driverPhone: request.newDriverPhone,
      requestType: "Driver Change",
    }));

  const requests = [...changeRequests, ...transportRequests];

  function getStatusColor(status) {
    if (status === "Accepted") {
      return Colors.primary;
    }

    if (status === "Rejected") {
      return Colors.danger;
    }

    return Colors.accent;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerWrap}>
        <Header title="My Requests" onBack={goBack} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.subtitle}>
          Check the status of your transport requests.
        </Text>

        {requests.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <FontAwesome name="inbox" size={28} color={Colors.primary} />
            </View>

            <Text style={styles.emptyTitle}>No Requests Yet</Text>

            <Text style={styles.emptyText}>
              Your submitted driver requests will appear here.
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.findButton,
                pressed && styles.pressed,
              ]}
              onPress={() => router.navigate("/parent/find-drivers")}
            >
              <Text style={styles.findButtonText}>Find Drivers</Text>
            </Pressable>
          </View>
        ) : (
          requests.map((request) => (
            <View key={request.id} style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.iconBox}>
                  <FontAwesome name="user" size={20} color={Colors.primaryDark} />
                </View>

                <View style={styles.driverInfo}>
                  <Text style={styles.driverName}>
                    {request.driverName || "Driver"}
                  </Text>

                  <Text style={styles.date}>
                    {request.requestType || "Transport Request"}
                  </Text>

                  <Text style={styles.date}>
                    Submitted: {request.createdAt || "Recently"}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: getStatusColor(request.status),
                    },
                  ]}
                >
                  <Text style={styles.statusText}>{request.status}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <Text style={styles.sectionTitle}>Child Details</Text>

              <Text style={styles.detail}>
                Name: {request.childName || "Not provided"}
              </Text>

              <Text style={styles.detail}>
                Class: {request.className || "Not provided"}
              </Text>

              <Text style={styles.detail}>
                School: {request.school || "Not provided"}
              </Text>

              {request.requestType === "Driver Change" && (
                <>
                  <View style={styles.divider} />

                  <Text style={styles.sectionTitle}>Driver Change Details</Text>

                  <Text style={styles.detail}>
                    Previous Driver: {request.currentDriver || "Not provided"}
                  </Text>
                </>
              )}

              <View style={styles.divider} />

              <Text style={styles.sectionTitle}>Driver Details</Text>

              <Text style={styles.detail}>
                Van: {request.van || "Not provided"}
              </Text>

              <Text style={styles.detail}>
                Phone: {request.driverPhone || "Not provided"}
              </Text>

              <Text style={styles.detail}>
                Pickup: {request.pickupTime || "Not provided"}
              </Text>

              <Text style={styles.detail}>
                Drop-off: {request.dropTime || "Not provided"}
              </Text>

              <View style={styles.divider} />

              <Text style={styles.detail}>
                Pickup Location: {request.pickupLocation || "Not provided"}
              </Text>

              <Text style={styles.detail}>
                Home Address: {request.homeAddress || "Not provided"}
              </Text>

              {request.instructions ? (
                <Text style={styles.detail}>
                  Instructions: {request.instructions}
                </Text>
              ) : null}
            </View>
          ))
        )}

        <View style={{ height: 30 }} />
      </ScrollView>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  subtitle: {
    color: Colors.muted,
    fontSize: 13,
    marginBottom: 18,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.85,
  },
  emptyContainer: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 36,
    paddingHorizontal: 26,
    alignItems: "center",
    marginTop: 30,
    ...Shadows.card,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.2,
  },
  emptyText: {
    color: Colors.muted,
    textAlign: "center",
    marginTop: 8,
    fontSize: 13,
    lineHeight: 20,
  },
  findButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 13,
    paddingHorizontal: 26,
    marginTop: 20,
  },
  findButtonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 17,
    marginBottom: 16,
    ...Shadows.card,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  driverInfo: {
    flex: 1,
    marginLeft: 12,
  },
  driverName: {
    color: Colors.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  date: {
    color: Colors.muted,
    fontSize: 11.5,
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: {
    color: Colors.surface,
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSoft,
    marginVertical: 13,
  },
  sectionTitle: {
    color: Colors.ink,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  detail: {
    color: Colors.muted,
    fontSize: 13,
    marginTop: 6,
    lineHeight: 19,
  },
});
