import { FontAwesome } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Header from "../../../../components/Header";
import MissingScreen from "../../../../components/MissingScreen";
import { Colors, Radius, Shadows } from "../../../../constants/design";
import { useDriver } from "../../../../hooks/useDriver";
import { useFee } from "../../../../hooks/useFee";
import { useParent } from "../../../../hooks/useParent";
import { useTransport } from "../../../../hooks/useTransport";
import { findSchoolLink } from "../../../../lib/driverSchools";
import { goBack } from "../../../../lib/goBack";

export default function DriverRequests() {
  const { driver, loaded, addStudent } = useDriver();
  const { createUnpaidFee } = useFee();

  const {
    getDriverChangeRequests,
    updateDriverChangeRequest,
    refresh: refreshChanges,
  } = useParent();

  const {
    getDriverRequests,
    updateJoinRequest,
    refresh: refreshJoin,
  } = useTransport();

  useFocusEffect(
    useCallback(() => {
      refreshJoin();
      refreshChanges();
    }, [refreshJoin, refreshChanges]),
  );

  const [busyId, setBusyId] = useState(null);

  const savedChildRef = useRef({});

  async function run(request, action) {
    if (busyId) return;
    setBusyId(request.id);
    try {
      await action(request);
    } catch {
      Alert.alert(
        "Not Saved",
        "The request could not be updated. Check your connection and try again.",
      );
    } finally {
      setBusyId(null);
    }
  }

  const studentRequests = driver ? getDriverRequests(driver.id) : [];
  const changeRequests = driver ? getDriverChangeRequests(driver.id) : [];

  async function acceptStudentRequest(request) {
    const amount = Number(request.monthlyFee);

    if (!amount || amount <= 0) {
      Alert.alert(
        "Fee Missing",
        "This request does not have a valid monthly fee. Ask the parent to submit a new request with a fee.",
      );
      return;
    }

    const month = new Date().toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });

    const schoolLink = request.schoolId
      ? null
      : await findSchoolLink(driver.id, request.school);
    const resolvedSchoolId = request.schoolId || schoolLink?.school_id || null;

    const childId = String(
      request.childId || savedChildRef.current[request.id] || "",
    );
    const student = {
      id: childId,
      childId,
      name: request.childName,
      className: request.className,
      school: request.school,
      schoolId: resolvedSchoolId,
      driverId: driver.id,
      driver: driver.name,
      driverName: driver.name,
      phone: driver.phone,
      driverPhone: driver.phone,
      van: driver.van,
      status: "Assigned",
      parentId: request.parentId,
      parentName: request.parentName,
      parentPhone: request.parentPhone,
      parentEmail: request.parentEmail,
      homeAddress: request.homeAddress,
      pickupLocation: request.pickupLocation,
      pickupTime: request.pickupTime || "",
      arrivalTime: request.dropTime || "",
      homeDistance: "",
      homeMinutes: "",
      schoolDistance: "",
      schoolMinutes: "",
      lastUpdated: "",
      instructions: request.instructions,
    };

    const savedStudent = await addStudent(student);
    savedChildRef.current[request.id] = savedStudent.id;

    await createUnpaidFee({
      parentId: request.parentId,
      childId: savedStudent.id,
      driverId: driver.id,
      childName: request.childName,
      school: request.school,
      month,
      amount,
      dueDate: `10 ${month}`,
      driverName: driver.name,
      driverPhone: driver.phone,
    });

    await updateJoinRequest(request.id, "Accepted");

    Alert.alert(
      "Request Accepted",
      `${request.childName} has been added to your student list. Monthly fee: Rs. ${amount.toLocaleString("en-PK")}.`,
    );
  }

  function rejectStudentRequest(request) {
    Alert.alert(
      "Reject Request",
      `Are you sure you want to reject ${request.childName}'s request?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: () =>
            run(request, () => updateJoinRequest(request.id, "Rejected")),
        },
      ],
    );
  }

  async function acceptChangeRequest(request) {
    const schoolLink = request.schoolId
      ? null
      : await findSchoolLink(driver.id, request.school);
    const resolvedSchoolId = request.schoolId || schoolLink?.school_id || null;

    const updatedStudent = {
      id: String(request.childId),
      childId: String(request.childId),
      name: request.childName,
      className: request.className,
      school: request.school,
      schoolId: resolvedSchoolId,
      parentId: request.parentId,
      parentName: request.parentName,
      parentPhone: request.parentPhone,
      parentEmail: request.parentEmail,
      homeAddress: request.homeAddress,
      pickupLocation: request.pickupLocation,
      instructions: request.instructions,
      driverId: driver.id,
      driver: driver.name,
      driverName: driver.name,
      phone: driver.phone,
      driverPhone: driver.phone,
      van: driver.van,
      pickupTime: request.pickupTime,
      arrivalTime: request.dropTime,
      status: "Assigned",
      lastUpdated: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    await addStudent(updatedStudent);
    await updateDriverChangeRequest(request.id, "Accepted");

    Alert.alert(
      "Request Accepted",
      `${request.childName} has been assigned to your van.`,
    );
  }

  function rejectChangeRequest(request) {
    Alert.alert(
      "Reject Driver Change",
      `Are you sure you want to reject ${request.childName}'s driver change request?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: () =>
            run(request, () =>
              updateDriverChangeRequest(request.id, "Rejected"),
            ),
        },
      ],
    );
  }

  if (!driver && !loaded) {
    return <MissingScreen title="Student Requests" loading />;
  }

  if (!driver) {
    return (
      <View style={styles.center}>
        <View style={styles.centerIcon}>
          <FontAwesome name="user-circle" size={34} color={Colors.muted} />
        </View>
        <Text style={styles.emptyTitle}>Driver Profile Not Linked</Text>
        <Text style={styles.emptyText}>
          Your account phone number must match the phone number of an available
          driver.
        </Text>
        <Pressable
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.pressed,
          ]}
          onPress={goBack}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const allRequests = [
    ...studentRequests.map((request) => ({
      ...request,
      requestType: "student",
    })),
    ...changeRequests.map((request) => ({
      ...request,
      requestType: "change",
    })),
  ];

  function getStatusMeta(status) {
    if (status === "Accepted") {
      return { color: Colors.primary, bg: Colors.primarySoft };
    }
    if (status === "Rejected") {
      return { color: Colors.danger, bg: Colors.dangerSoft };
    }
    return { color: Colors.accent, bg: Colors.accentSoft };
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerWrap}>
        <Header
          title="Student Requests"
          subtitle="Review and manage parents' transport requests."
          onBack={goBack}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.driverCard}>
          <View style={styles.driverAvatar}>
            <FontAwesome name="user" size={18} color={Colors.primaryDark} />
          </View>
          <View style={styles.driverInfo}>
            <Text style={styles.driverName}>{driver.name}</Text>
            <Text style={styles.driverPhone}>{driver.phone}</Text>
          </View>
          <View style={styles.driverVanPill}>
            <FontAwesome name="bus" size={12} color={Colors.accent} />
            <Text style={styles.driverVanText}>{driver.van}</Text>
          </View>
        </View>

        {allRequests.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <FontAwesome name="inbox" size={28} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No Requests Yet</Text>
            <Text style={styles.emptyText}>
              New student and driver change requests will appear here.
            </Text>
          </View>
        ) : (
          allRequests.map((request) => {
            const isChangeRequest = request.requestType === "change";
            const meta = getStatusMeta(request.status);

            return (
              <View
                key={`${request.requestType}-${request.id}`}
                style={styles.card}
              >
                <View style={styles.topRow}>
                  <View
                    style={[
                      styles.iconBox,
                      isChangeRequest && styles.iconBoxAmber,
                    ]}
                  >
                    <FontAwesome
                      name={isChangeRequest ? "exchange" : "child"}
                      size={20}
                      color={
                        isChangeRequest ? Colors.accent : Colors.primaryDark
                      }
                    />
                  </View>

                  <View style={styles.studentInfo}>
                    <Text style={styles.studentName}>{request.childName}</Text>
                    <Text style={styles.date}>
                      {isChangeRequest
                        ? "Driver Change Request"
                        : `Submitted: ${request.createdAt}`}
                    </Text>
                  </View>

                  <View
                    style={[styles.statusBadge, { backgroundColor: meta.bg }]}
                  >
                    <Text style={[styles.statusText, { color: meta.color }]}>
                      {request.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <Text style={styles.sectionTitle}>Student Details</Text>
                <Text style={styles.detail}>Name: {request.childName}</Text>
                <Text style={styles.detail}>
                  Class: {request.className || "Not provided"}
                </Text>
                <Text style={styles.detail}>School: {request.school}</Text>

                {!isChangeRequest ? (
                  <View style={styles.feeBox}>
                    <Text style={styles.feeLabel}>Proposed Monthly Fee</Text>
                    <Text style={styles.feeAmount}>
                      Rs.{" "}
                      {Number(request.monthlyFee || 0).toLocaleString("en-PK")}
                    </Text>
                  </View>
                ) : (
                  <>
                    <View style={styles.divider} />
                    <Text style={styles.sectionTitle}>
                      Driver Change Details
                    </Text>
                    <Text style={styles.detail}>
                      Previous Driver: {request.currentDriver}
                    </Text>
                    <Text style={styles.detail}>
                      New Driver: {request.newDriver}
                    </Text>
                    <Text style={styles.detail}>Van: {request.van}</Text>
                    <Text style={styles.detail}>
                      Pickup Time: {request.pickupTime || "Not provided"}
                    </Text>
                    <Text style={styles.detail}>
                      Drop-off Time: {request.dropTime || "Not provided"}
                    </Text>
                  </>
                )}

                <View style={styles.divider} />
                <Text style={styles.sectionTitle}>Parent Details</Text>
                <Text style={styles.detail}>
                  Name: {request.parentName || "Not provided"}
                </Text>
                <Text style={styles.detail}>
                  Phone: {request.parentPhone || "Not provided"}
                </Text>
                <Text style={styles.detail}>
                  Email: {request.parentEmail || "Not provided"}
                </Text>

                <View style={styles.divider} />
                <Text style={styles.sectionTitle}>Pickup Details</Text>
                <Text style={styles.detail}>
                  Home Address: {request.homeAddress || "Not provided"}
                </Text>
                <Text style={styles.detail}>
                  Pickup Location: {request.pickupLocation || "Not provided"}
                </Text>
                {!isChangeRequest ? (
                  <>
                    <Text style={styles.detail}>
                      Pickup Time: {request.pickupTime || "Not provided"}
                    </Text>
                    <Text style={styles.detail}>
                      Drop-off Time: {request.dropTime || "Not provided"}
                    </Text>
                  </>
                ) : null}
                <Text style={styles.detail}>
                  Instructions: {request.instructions || "None"}
                </Text>

                {request.status === "Pending" ? (
                  <View style={styles.actionRow}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.rejectButton,
                        pressed && styles.pressed,
                      ]}
                      onPress={() =>
                        isChangeRequest
                          ? rejectChangeRequest(request)
                          : rejectStudentRequest(request)
                      }
                    >
                      <Text style={styles.rejectText}>Reject</Text>
                    </Pressable>

                    <Pressable
                      style={({ pressed }) => [
                        styles.acceptButton,
                        pressed && styles.pressed,
                      ]}
                      onPress={() =>
                        isChangeRequest
                          ? run(request, acceptChangeRequest)
                          : run(request, acceptStudentRequest)
                      }
                      disabled={Boolean(busyId)}
                    >
                      <Text style={styles.buttonText}>
                        {busyId === request.id
                          ? "Saving…"
                          : isChangeRequest
                            ? "Accept Change"
                            : "Accept Request"}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })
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
  pressed: {
    opacity: 0.85,
  },
  driverCard: {
    flexWrap: "wrap",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    padding: 15,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    gap: 12,
    ...Shadows.card,
  },
  driverAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  driverInfo: {
    minWidth: 130,
    flex: 1,
  },
  driverName: {
    color: Colors.ink,
    fontSize: 14.5,
    fontWeight: "700",
  },
  driverPhone: {
    color: Colors.muted,
    fontSize: 12,
    marginTop: 4,
  },
  driverVanPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  driverVanText: {
    color: Colors.accent,
    fontSize: 11,
    fontWeight: "800",
  },
  emptyContainer: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 36,
    paddingHorizontal: 26,
    alignItems: "center",
    marginTop: 25,
    ...Shadows.card,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 21,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 17,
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
    flexWrap: "wrap",
    rowGap: 8,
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
  iconBoxAmber: {
    backgroundColor: Colors.accentSoft,
  },
  studentInfo: {
    minWidth: 130,
    flex: 1,
    marginLeft: 12,
  },
  studentName: {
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
    fontSize: 12.5,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  detail: {
    color: Colors.muted,
    fontSize: 13,
    marginTop: 6,
    lineHeight: 19,
  },
  feeBox: {
    backgroundColor: Colors.primaryTint,
    borderRadius: Radius.md,
    padding: 14,
    marginTop: 13,
    borderWidth: 1,
    borderColor: Colors.primarySoft,
  },
  feeLabel: {
    color: Colors.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  feeAmount: {
    color: Colors.ink,
    fontSize: 20,
    fontWeight: "800",
    marginTop: 5,
    letterSpacing: -0.3,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  rejectButton: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Colors.danger,
    borderRadius: Radius.md,
    padding: 13,
    alignItems: "center",
    backgroundColor: Colors.surface,
  },
  rejectText: {
    color: Colors.danger,
    fontWeight: "700",
    fontSize: 13.5,
  },
  acceptButton: {
    flex: 1.5,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 13,
    alignItems: "center",
  },
  buttonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 13.5,
  },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: 26,
  },
  centerIcon: {
    width: 74,
    height: 74,
    borderRadius: 24,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  backButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 14,
    paddingHorizontal: 26,
    marginTop: 20,
  },
});
