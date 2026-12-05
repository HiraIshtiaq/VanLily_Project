import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useParent } from "../../../hooks/useParent";

export default function ChildDetails() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { getChildById } = useParent();

  const child = getChildById(id);

  if (!child) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Child details not found.</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const steps = [
    { title: "Van approaching home", icon: "home" },
    { title: "Picked up", icon: "child" },
    { title: "On the way to school", icon: "bus" },
    { title: "Arrived at school", icon: "check-circle" },
  ];

  const statusIndex = {
    Approaching: 0,
    "Picked Up": 1,
    "On the way": 2,
    Arrived: 3,
  };

  const currentStep = statusIndex[child.status] ?? 0;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <FontAwesome name="angle-left" size={25} color="#493B32" />
        </Pressable>
        <Text style={styles.headerTitle}>Journey Details</Text>
        <View style={{ width: 35 }} />
      </View>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <FontAwesome name="user" size={30} color="#74836A" />
        </View>
        <Text style={styles.childName}>{child.name}</Text>
        <Text style={styles.school}>{child.school}</Text>
        <Text style={styles.className}>{child.className}</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{child.status}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Journey Progress</Text>

      <View style={styles.card}>
        {steps.map((step, index) => {
          const completed = index <= currentStep;

          return (
            <View key={step.title} style={styles.stepRow}>
              <View style={styles.stepIndicator}>
                <View
                  style={[
                    styles.stepCircle,
                    completed && styles.completedCircle,
                  ]}
                >
                  <FontAwesome
                    name={step.icon}
                    size={14}
                    color={completed ? "#FFFFFF" : "#79695B"}
                  />
                </View>
                {index !== steps.length - 1 && (
                  <View
                    style={[
                      styles.stepLine,
                      index < currentStep && styles.completedLine,
                    ]}
                  />
                )}
              </View>

              <View style={styles.stepContent}>
                <Text
                  style={[styles.stepTitle, completed && styles.completedText]}
                >
                  {step.title}
                </Text>
                {index === currentStep && (
                  <Text style={styles.currentLabel}>Current status</Text>
                )}
              </View>
            </View>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>Journey Information</Text>

      <View style={styles.card}>
        <View style={styles.infoRow}>
          <FontAwesome name="home" size={18} color="#74836A" />
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Home distance</Text>
            <Text style={styles.infoValue}>{child.homeDistance}</Text>
          </View>
          <Text style={styles.eta}>{child.homeMinutes}</Text>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <FontAwesome name="graduation-cap" size={18} color="#74836A" />
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>School distance</Text>
            <Text style={styles.infoValue}>{child.schoolDistance}</Text>
          </View>
          <Text style={styles.eta}>{child.schoolMinutes}</Text>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <FontAwesome name="clock-o" size={18} color="#74836A" />
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Pickup time</Text>
            <Text style={styles.infoValue}>{child.pickupTime}</Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <FontAwesome name="flag-checkered" size={18} color="#74836A" />
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Expected school arrival</Text>
            <Text style={styles.infoValue}>{child.arrivalTime}</Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <FontAwesome name="refresh" size={18} color="#74836A" />
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Last updated</Text>
            <Text style={styles.infoValue}>{child.lastUpdated}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Driver Information</Text>

      <View style={styles.card}>
        <View style={styles.infoRow}>
          <FontAwesome name="user-circle" size={22} color="#74836A" />
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Driver name</Text>
            <Text style={styles.infoValue}>{child.driver}</Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <FontAwesome name="phone" size={20} color="#74836A" />
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Contact number</Text>
            <Text style={styles.infoValue}>{child.phone}</Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <FontAwesome name="bus" size={20} color="#74836A" />
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Van number</Text>
            <Text style={styles.infoValue}>{child.van}</Text>
          </View>
        </View>
      </View>

      <Pressable
        style={styles.absenceButton}
        onPress={() =>
          router.push({
            pathname: "/parent/absence",
            params: { childId: child.id },
          })
        }
      >
        <FontAwesome name="calendar-times-o" size={17} color="#FFFFFF" />
        <Text style={styles.absenceButtonText}>Report Absence</Text>
      </Pressable>

      <Pressable
        style={styles.changeDriverButton}
        onPress={() => router.push(`/parent/change-driver/${child.id}`)}
      >
        <FontAwesome name="exchange" size={16} color="#493B32" />
        <Text style={styles.changeDriverText}>Change Driver</Text>
      </Pressable>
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
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    width: 35,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#493B32",
  },
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    alignItems: "center",
    padding: 20,
    marginBottom: 22,
  },
  avatar: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
  },
  childName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#493B32",
    marginTop: 10,
  },
  school: {
    fontSize: 13,
    color: "#79695B",
    marginTop: 5,
  },
  className: {
    fontSize: 12,
    color: "#79695B",
    marginTop: 3,
  },
  statusBadge: {
    backgroundColor: "#74836A",
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: 15,
    marginTop: 12,
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#493B32",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 17,
    marginBottom: 22,
  },
  stepRow: {
    flexDirection: "row",
    minHeight: 58,
  },
  stepIndicator: {
    alignItems: "center",
    width: 35,
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#E8D9C5",
    justifyContent: "center",
    alignItems: "center",
  },
  completedCircle: {
    backgroundColor: "#74836A",
  },
  stepLine: {
    width: 2,
    height: 28,
    backgroundColor: "#E8D9C5",
  },
  completedLine: {
    backgroundColor: "#74836A",
  },
  stepContent: {
    marginLeft: 12,
    paddingTop: 5,
  },
  stepTitle: {
    fontSize: 13,
    color: "#79695B",
  },
  completedText: {
    color: "#493B32",
    fontWeight: "bold",
  },
  currentLabel: {
    color: "#74836A",
    fontSize: 11,
    marginTop: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 42,
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
  },
  infoLabel: {
    fontSize: 11,
    color: "#79695B",
  },
  infoValue: {
    fontSize: 13,
    color: "#493B32",
    fontWeight: "bold",
    marginTop: 3,
  },
  eta: {
    fontSize: 13,
    color: "#74836A",
    fontWeight: "bold",
  },
  infoDivider: {
    height: 1,
    backgroundColor: "#E8D9C5",
    marginVertical: 9,
  },
  absenceButton: {
    backgroundColor: "#A64B43",
    padding: 15,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  absenceButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    marginLeft: 9,
  },
  notFound: {
    flex: 1,
    backgroundColor: "#F6F0E6",
    justifyContent: "center",
    alignItems: "center",
  },
  notFoundText: {
    color: "#493B32",
    fontSize: 16,
  },
  backText: {
    color: "#74836A",
    marginTop: 15,
  },

  changeDriverButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#74836A",
    marginTop: 12,
  },
  changeDriverText: {
    color: "#493B32",
    fontWeight: "bold",
    fontSize: 14,
  },
});
