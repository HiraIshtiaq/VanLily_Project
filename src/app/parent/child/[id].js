import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Header from "../../../components/Header";
import { useParent } from "../../../hooks/useParent";
import { Colors, Radius, Shadows } from "../../../constants/design";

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

  const statusColor =
    child.status === "Arrived"
      ? Colors.primary
      : child.status === "Absent"
        ? Colors.danger
        : child.status === "Approaching"
          ? Colors.accent
          : Colors.muted;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Header title="Journey Details" onBack={() => router.back()} />

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <FontAwesome name="user" size={28} color={Colors.primaryDark} />
        </View>
        <Text style={styles.childName}>{child.name}</Text>
        <Text style={styles.school}>{child.school}</Text>
        <Text style={styles.className}>{child.className}</Text>
        <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
          <Text style={styles.statusText}>{child.status}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Journey Progress</Text>

      <View style={styles.card}>
        {steps.map((step, index) => {
          const completed = index <= currentStep;
          const isCurrent = index === currentStep;

          return (
            <View key={step.title} style={styles.stepRow}>
              <View style={styles.stepIndicator}>
                <View
                  style={[
                    styles.stepCircle,
                    completed && styles.completedCircle,
                    isCurrent && styles.currentCircle,
                  ]}
                >
                  <FontAwesome
                    name={step.icon}
                    size={13}
                    color={completed ? Colors.surface : Colors.faint}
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
                  style={[
                    styles.stepTitle,
                    completed && styles.completedText,
                    isCurrent && styles.currentText,
                  ]}
                >
                  {step.title}
                </Text>
                {isCurrent && (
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
          <View style={styles.infoIcon}>
            <FontAwesome name="home" size={16} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Home distance</Text>
            <Text style={styles.infoValue}>{child.homeDistance}</Text>
          </View>
          <Text style={styles.eta}>{child.homeMinutes}</Text>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome
              name="graduation-cap"
              size={16}
              color={Colors.primaryDark}
            />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>School distance</Text>
            <Text style={styles.infoValue}>{child.schoolDistance}</Text>
          </View>
          <Text style={styles.eta}>{child.schoolMinutes}</Text>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="clock-o" size={16} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Pickup time</Text>
            <Text style={styles.infoValue}>{child.pickupTime}</Text>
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
            <Text style={styles.infoLabel}>Expected school arrival</Text>
            <Text style={styles.infoValue}>{child.arrivalTime}</Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="refresh" size={15} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Last updated</Text>
            <Text style={styles.infoValue}>{child.lastUpdated}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Driver Information</Text>

      <View style={styles.card}>
        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome
              name="user-circle"
              size={19}
              color={Colors.primaryDark}
            />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Driver name</Text>
            <Text style={styles.infoValue}>{child.driver}</Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="phone" size={16} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Contact number</Text>
            <Text style={styles.infoValue}>{child.phone}</Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <FontAwesome name="bus" size={16} color={Colors.primaryDark} />
          </View>
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>Van number</Text>
            <Text style={styles.infoValue}>{child.van}</Text>
          </View>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.absenceButton,
          pressed && styles.pressed,
        ]}
        onPress={() =>
          router.push({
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
        onPress={() => router.push(`/parent/change-driver/${child.id}`)}
      >
        <FontAwesome name="exchange" size={15} color={Colors.ink} />
        <Text style={styles.changeDriverText}>Change Driver</Text>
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
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  childName: {
    fontSize: 21,
    fontWeight: "800",
    color: Colors.ink,
    marginTop: 13,
    letterSpacing: -0.2,
  },
  school: {
    fontSize: 13,
    color: Colors.muted,
    marginTop: 5,
  },
  className: {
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
  stepRow: {
    flexDirection: "row",
    minHeight: 56,
  },
  stepIndicator: {
    alignItems: "center",
    width: 34,
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.borderSoft,
    justifyContent: "center",
    alignItems: "center",
  },
  completedCircle: {
    backgroundColor: Colors.primary,
  },
  currentCircle: {
    borderWidth: 3,
    borderColor: Colors.primarySoft,
  },
  stepLine: {
    width: 2,
    height: 26,
    backgroundColor: Colors.border,
  },
  completedLine: {
    backgroundColor: Colors.primary,
  },
  stepContent: {
    marginLeft: 13,
    paddingTop: 4,
    flex: 1,
  },
  stepTitle: {
    fontSize: 13,
    color: Colors.faint,
  },
  completedText: {
    color: Colors.ink,
    fontWeight: "700",
  },
  currentText: {
    color: Colors.primaryDark,
    fontWeight: "800",
  },
  currentLabel: {
    color: Colors.primary,
    fontSize: 10.5,
    fontWeight: "700",
    marginTop: 4,
    letterSpacing: 0.3,
    textTransform: "uppercase",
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
  eta: {
    fontSize: 13,
    color: Colors.primaryDark,
    fontWeight: "800",
  },
  infoDivider: {
    height: 1,
    backgroundColor: Colors.borderSoft,
    marginVertical: 9,
  },
  pressed: {
    opacity: 0.85,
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
  notFound: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  notFoundText: {
    color: Colors.ink,
    fontSize: 16,
    fontWeight: "600",
  },
  backText: {
    color: Colors.primaryDark,
    marginTop: 15,
    fontWeight: "700",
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
  bottomSpace: {
    height: 30,
  },
});
