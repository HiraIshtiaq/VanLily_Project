import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useContext } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AuthContext } from "../../context/AuthContext";
import { useParent } from "../../hooks/useParent";
import { useTransport } from "../../hooks/useTransport";

export default function ParentRequests() {
  const router = useRouter();
  const { user } = useContext(AuthContext);

  const { getParentRequests } = useTransport();
  const { driverChangeRequests } = useParent();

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
      return "#74836A";
    }

    if (status === "Rejected") {
      return "#A64B43";
    }

    return "#C18A35";
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="arrow-left" size={20} color="#493B32" />
        </Pressable>

        <Text style={styles.headerTitle}>My Requests</Text>

        <View style={{ width: 20 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>
          Check the status of your transport requests.
        </Text>

        {requests.length === 0 ? (
          <View style={styles.emptyContainer}>
            <FontAwesome name="inbox" size={45} color="#74836A" />

            <Text style={styles.emptyTitle}>No Requests Yet</Text>

            <Text style={styles.emptyText}>
              Your submitted driver requests will appear here.
            </Text>

            <Pressable
              style={styles.findButton}
              onPress={() => router.push("/parent/find-drivers")}
            >
              <Text style={styles.findButtonText}>Find Drivers</Text>
            </Pressable>
          </View>
        ) : (
          requests.map((request) => (
            <View key={request.id} style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.iconBox}>
                  <FontAwesome name="user" size={22} color="#74836A" />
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
    backgroundColor: "#F6F0E6",
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 55,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#493B32",
  },
  subtitle: {
    color: "#79695B",
    marginBottom: 18,
  },
  emptyContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 25,
    alignItems: "center",
    marginTop: 30,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#493B32",
    marginTop: 15,
  },
  emptyText: {
    color: "#79695B",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  findButton: {
    backgroundColor: "#74836A",
    borderRadius: 9,
    padding: 13,
    paddingHorizontal: 25,
    marginTop: 18,
  },
  findButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 16,
    marginBottom: 15,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBox: {
    width: 43,
    height: 43,
    borderRadius: 24,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  driverInfo: {
    flex: 1,
    marginLeft: 11,
  },
  driverName: {
    color: "#493B32",
    fontSize: 15,
    fontWeight: "bold",
  },
  date: {
    color: "#79695B",
    fontSize: 11,
    marginTop: 5,
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
  },
  divider: {
    height: 1,
    backgroundColor: "#E8D9C5",
    marginVertical: 13,
  },
  sectionTitle: {
    color: "#493B32",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 5,
  },
  detail: {
    color: "#79695B",
    fontSize: 13,
    marginTop: 6,
  },
});
