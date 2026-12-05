import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useDriver } from "../../../hooks/useDriver";

export default function StudentDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { students } = useDriver();

  const student = students.find((item) => String(item.id) === String(id));

  if (!student) {
    return (
      <View style={styles.center}>
        <FontAwesome name="user-times" size={45} color="#74836A" />
        <Text style={styles.emptyTitle}>Student Not Found</Text>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.buttonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="arrow-left" size={20} color="#493B32" />
        </Pressable>
        <Text style={styles.headerTitle}>Student Details</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <FontAwesome name="child" size={35} color="#74836A" />
          </View>
          <Text style={styles.name}>{student.name}</Text>
          <Text style={styles.school}>{student.school}</Text>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>
              {student.status || "Assigned"}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Student Information</Text>
          <Detail
            icon="graduation-cap"
            label="Class"
            value={student.className}
          />
          <Detail icon="school" label="School" value={student.school} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Parent Information</Text>
          <Detail icon="user" label="Parent Name" value={student.parentName} />
          <Detail
            icon="phone"
            label="Phone Number"
            value={student.parentPhone}
          />
          <Detail icon="envelope" label="Email" value={student.parentEmail} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Pickup Information</Text>
          <Detail
            icon="home"
            label="Home Address"
            value={student.homeAddress}
          />
          <Detail
            icon="map-marker"
            label="Pickup Location"
            value={student.pickupLocation}
          />
          <Detail
            icon="clock-o"
            label="Pickup Time"
            value={student.pickupTime}
          />
          <Detail
            icon="clock-o"
            label="Drop-off Time"
            value={student.arrivalTime}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Transport Information</Text>
          <Detail icon="bus" label="Van Number" value={student.van} />
          <Detail icon="user" label="Driver Name" value={student.driver} />
        </View>

        {student.instructions ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Special Instructions</Text>
            <Text style={styles.instruction}>{student.instructions}</Text>
          </View>
        ) : null}

        <View style={{ height: 25 }} />
      </ScrollView>
    </View>
  );
}

function Detail({ icon, label, value }) {
  return (
    <View style={styles.detailRow}>
      <FontAwesome name={icon} size={16} color="#74836A" />
      <View style={styles.detailInfo}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value || "Not provided"}</Text>
      </View>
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
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 55,
    paddingBottom: 20,
  },
  headerTitle: {
    color: "#493B32",
    fontSize: 20,
    fontWeight: "bold",
  },
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    alignItems: "center",
    padding: 22,
    marginBottom: 16,
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#EEF1E9",
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    color: "#493B32",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 12,
  },
  school: {
    color: "#79695B",
    fontSize: 13,
    marginTop: 5,
  },
  statusBadge: {
    backgroundColor: "#EEF1E9",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 12,
  },
  statusText: {
    color: "#74836A",
    fontSize: 12,
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 16,
    marginBottom: 14,
  },
  sectionTitle: {
    color: "#493B32",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 15,
    gap: 12,
  },
  detailInfo: {
    flex: 1,
  },
  label: {
    color: "#79695B",
    fontSize: 11,
  },
  value: {
    color: "#493B32",
    fontSize: 13,
    fontWeight: "500",
    marginTop: 4,
  },
  instruction: {
    color: "#79695B",
    fontSize: 13,
    lineHeight: 20,
  },
  center: {
    flex: 1,
    backgroundColor: "#F6F0E6",
    justifyContent: "center",
    alignItems: "center",
  },
  emptyTitle: {
    color: "#493B32",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 15,
  },
  backButton: {
    backgroundColor: "#74836A",
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 9,
    marginTop: 18,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
