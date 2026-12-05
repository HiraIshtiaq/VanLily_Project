import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useContext } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AuthContext } from "../../../context/AuthContext";
import { useParent } from "../../../hooks/useParent";

export default function ParentDashboard() {
  const router = useRouter();
  const { user } = useContext(AuthContext);
  const { childrenList } = useParent();
  const getStatusColor = (status) => {
    if (status === "Arrived") return "#74836A";
    if (status === "Absent") return "#A64B43";
    if (status === "Approaching") return "#C18B45";
    return "#493B32";
  };
  const isPickedUp = (status) => {
    return (
      status === "On the way" || status === "Picked Up" || status === "Arrived"
    );
  };
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good Morning,</Text>
          <Text style={styles.name}>{user?.name || "Parent"}</Text>
          <Text style={styles.subtitle}>Here is your children's journey</Text>
        </View>
        <Pressable
          style={styles.notificationButton}
          onPress={() => router.push("/parent/notification")}
        >
          <FontAwesome name="bell-o" size={20} color="#493B32" />
        </Pressable>
      </View>
      {/* //Added new */}
      <View>
        <Pressable
          style={styles.actionButton}
          onPress={() => router.push("/parent/find-drivers")}
        >
          <FontAwesome name="search" size={17} color="#493B32" />
          <Text style={styles.actionText}>Find Drivers</Text>
        </Pressable>

        <Pressable
          style={styles.actionButton}
          onPress={() => router.push("/parent/requests")}
        >
          <FontAwesome name="file-text-o" size={17} color="#493B32" />
          <Text style={styles.actionText}>My Requests</Text>
        </Pressable>
      </View>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your Children</Text>
        <Text style={styles.childCount}>
          {childrenList.length}{" "}
          {childrenList.length === 1 ? "Child" : "Children"}
        </Text>
      </View>
      {childrenList.map((child) => {
        const pickedUp = isPickedUp(child.status);

        return (
          <Pressable
            key={child.id}
            style={styles.childCard}
            onPress={() => router.push(`/parent/child/${child.id}`)}
          >
            <View style={styles.cardHeader}>
              <View style={styles.avatar}>
                <FontAwesome name="user" size={23} color="#74836A" />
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
              <View style={styles.journeyIcon}>
                <FontAwesome
                  name={pickedUp ? "bus" : "home"}
                  size={17}
                  color="#74836A"
                />
              </View>

              <View style={styles.journeyInfo}>
                <Text style={styles.journeyTitle}>
                  {pickedUp
                    ? "On the way to school"
                    : "Van approaching your home"}
                </Text>
                <Text style={styles.journeySubtitle}>
                  {pickedUp
                    ? `${child.schoolDistance} away from school`
                    : `${child.homeDistance} away from home`}
                </Text>
              </View>

              <View style={styles.eta}>
                <Text style={styles.etaTime}>
                  {pickedUp ? child.schoolMinutes : child.homeMinutes}
                </Text>
                <Text style={styles.etaLabel}>Estimated</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.driverRow}>
              <View style={styles.driverInfo}>
                <FontAwesome name="user-circle" size={17} color="#79695B" />
                <Text style={styles.driverText}>{child.driver}</Text>
              </View>

              <View style={styles.vanInfo}>
                <FontAwesome name="bus" size={16} color="#79695B" />
                <Text style={styles.driverText}>{child.van}</Text>
              </View>
            </View>

            <View style={styles.cardFooter}>
              <Text style={styles.detailsText}>View journey details</Text>
              <FontAwesome name="angle-right" size={19} color="#74836A" />
            </View>
          </Pressable>
        );
      })}
      {childrenList.length === 0 && (
        <View style={styles.emptyBox}>
          <FontAwesome name="users" size={30} color="#79695B" />
          <Text style={styles.emptyText}>No children added yet.</Text>
        </View>
      )}
      <View style={styles.bottomSpace} />
    </ScrollView>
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
    paddingBottom: 25,
  },
  greeting: {
    fontSize: 15,
    color: "#79695B",
  },
  name: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#493B32",
    marginTop: 3,
  },
  subtitle: {
    fontSize: 13,
    color: "#79695B",
    marginTop: 5,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#493B32",
  },
  childCount: {
    fontSize: 13,
    color: "#79695B",
  },
  childCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 15,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
  },
  childInfo: {
    flex: 1,
    marginLeft: 11,
  },
  childName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#493B32",
  },
  school: {
    fontSize: 12,
    color: "#79695B",
    marginTop: 3,
  },
  className: {
    fontSize: 11,
    color: "#79695B",
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 12,
    marginLeft: 5,
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
  },
  divider: {
    height: 1,
    backgroundColor: "#E8D9C5",
    marginVertical: 13,
  },
  journeyBox: {
    flexDirection: "row",
    alignItems: "center",
  },
  journeyIcon: {
    width: 37,
    height: 37,
    borderRadius: 19,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
  },
  journeyInfo: {
    flex: 1,
    marginLeft: 10,
  },
  journeyTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#493B32",
  },
  journeySubtitle: {
    fontSize: 11,
    color: "#79695B",
    marginTop: 4,
  },
  eta: {
    alignItems: "flex-end",
  },
  etaTime: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#74836A",
  },
  etaLabel: {
    fontSize: 10,
    color: "#79695B",
    marginTop: 2,
  },
  driverRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  driverInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  vanInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  driverText: {
    fontSize: 11,
    color: "#79695B",
    marginLeft: 7,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 13,
  },
  detailsText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#74836A",
  },
  emptyBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 30,
    alignItems: "center",
  },
  emptyText: {
    color: "#79695B",
    marginTop: 10,
  },
  bottomSpace: {
    height: 30,
  },

  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#EEF1E9",
    borderRadius: 10,
    padding: 14,
    marginTop: 10,
  },
  actionText: {
    color: "#493B32",
    fontSize: 14,
    fontWeight: "bold",
  },
});
