import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useContext } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AuthContext } from "../../context/AuthContext";
import { availableDrivers } from "../../data/drivers";
import { useDriver } from "../../hooks/useDriver";
import { useFee } from "../../hooks/useFee";
import { useParent } from "../../hooks/useParent";
import { useTransport } from "../../hooks/useTransport";

export default function DriverRequests() {
  const router = useRouter();
  const { user } = useContext(AuthContext);
  const { addStudent } = useDriver();
  const { createUnpaidFee } = useFee();

  const {
    addChild,
    getChildById,
    getDriverChangeRequests,
    updateDriverChangeRequest,
  } = useParent();

  const { getDriverRequests, updateJoinRequest } = useTransport();

  const driver = availableDrivers.find((item) => item.phone === user?.phone);

  const studentRequests = driver ? getDriverRequests(driver.id) : [];
  const changeRequests = driver ? getDriverChangeRequests(driver.id) : [];

  function acceptStudentRequest(request) {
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

    const student = {
      id: String(request.childId),
      childId: String(request.childId),
      name: request.childName,
      className: request.className,
      school: request.school,
      driverId: driver.id,
      driver: driver.name,
      driverName: driver.name,
      phone: driver.phone,
      driverPhone: driver.phone,
      van: driver.van,
      status: "Assigned",
      parentName: request.parentName,
      parentPhone: request.parentPhone,
      parentEmail: request.parentEmail,
      homeAddress: request.homeAddress,
      pickupLocation: request.pickupLocation,
      pickupTime: request.pickupTime || "7:30 AM",
      arrivalTime: request.dropTime || "2:30 PM",
      homeDistance: "1.2 km",
      homeMinutes: "5 min",
      schoolDistance: "2.5 km",
      schoolMinutes: "10 min",
      lastUpdated: "7:25 AM",
      instructions: request.instructions,
    };

    addStudent(student);
    addChild(student);

    createUnpaidFee({
      childId: String(request.childId),
      childName: request.childName,
      school: request.school,
      month,
      amount,
      dueDate: `10 ${month}`,
      driverName: driver.name,
      driverPhone: driver.phone,
    });

    updateJoinRequest(request.id, "Accepted");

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
          onPress: () => updateJoinRequest(request.id, "Rejected"),
        },
      ],
    );
  }

  function acceptChangeRequest(request) {
    const child = getChildById(request.childId);

    if (!child) {
      Alert.alert("Student Not Found", "This student could not be found.");
      return;
    }

    const updatedStudent = {
      ...child,
      id: String(request.childId),
      childId: String(request.childId),
      name: request.childName,
      className: request.className || child.className,
      school: request.school || child.school,
      parentName: request.parentName || child.parentName,
      parentPhone: request.parentPhone || child.parentPhone,
      parentEmail: request.parentEmail || child.parentEmail,
      homeAddress: request.homeAddress || child.homeAddress,
      pickupLocation: request.pickupLocation || child.pickupLocation,
      instructions: request.instructions || child.instructions,
      driverId: driver.id,
      driver: driver.name,
      driverName: driver.name,
      phone: driver.phone,
      driverPhone: driver.phone,
      van: driver.van,
      pickupTime: request.pickupTime,
      arrivalTime: request.dropTime,
      status: "Assigned",
      lastUpdated: "Updated",
    };

    addChild(updatedStudent);
    addStudent(updatedStudent);
    updateDriverChangeRequest(request.id, "Accepted");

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
          onPress: () => updateDriverChangeRequest(request.id, "Rejected"),
        },
      ],
    );
  }

  if (!driver) {
    return (
      <View style={styles.center}>
        <FontAwesome name="user-circle" size={45} color="#74836A" />
        <Text style={styles.emptyTitle}>Driver Profile Not Linked</Text>
        <Text style={styles.emptyText}>
          Your account phone number must match the phone number of an available
          driver.
        </Text>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="arrow-left" size={20} color="#493B32" />
        </Pressable>
        <Text style={styles.headerTitle}>Student Requests</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>
          Review and manage parents' transport requests.
        </Text>

        <View style={styles.driverCard}>
          <FontAwesome name="user-circle" size={24} color="#74836A" />
          <View style={styles.driverInfo}>
            <Text style={styles.driverName}>{driver.name}</Text>
            <Text style={styles.driverPhone}>{driver.phone}</Text>
          </View>
        </View>

        {allRequests.length === 0 ? (
          <View style={styles.emptyContainer}>
            <FontAwesome name="inbox" size={45} color="#74836A" />
            <Text style={styles.emptyTitle}>No Requests Yet</Text>
            <Text style={styles.emptyText}>
              New student and driver change requests will appear here.
            </Text>
          </View>
        ) : (
          allRequests.map((request) => {
            const isChangeRequest = request.requestType === "change";

            return (
              <View
                key={`${request.requestType}-${request.id}`}
                style={styles.card}
              >
                <View style={styles.topRow}>
                  <View style={styles.iconBox}>
                    <FontAwesome
                      name={isChangeRequest ? "exchange" : "child"}
                      size={23}
                      color="#74836A"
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
                    style={[
                      styles.statusBadge,
                      request.status === "Accepted"
                        ? styles.accepted
                        : request.status === "Rejected"
                          ? styles.rejected
                          : styles.pending,
                    ]}
                  >
                    <Text style={styles.statusText}>{request.status}</Text>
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
                      Pickup Time: {request.pickupTime}
                    </Text>
                    <Text style={styles.detail}>
                      Drop-off Time: {request.dropTime}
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
                      style={styles.rejectButton}
                      onPress={() =>
                        isChangeRequest
                          ? rejectChangeRequest(request)
                          : rejectStudentRequest(request)
                      }
                    >
                      <Text style={styles.rejectText}>Reject</Text>
                    </Pressable>

                    <Pressable
                      style={styles.acceptButton}
                      onPress={() =>
                        isChangeRequest
                          ? acceptChangeRequest(request)
                          : acceptStudentRequest(request)
                      }
                    >
                      <Text style={styles.buttonText}>
                        {isChangeRequest ? "Accept Change" : "Accept Request"}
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
  driverCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    marginBottom: 18,
    gap: 12,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    color: "#493B32",
    fontSize: 15,
    fontWeight: "bold",
  },
  driverPhone: {
    color: "#79695B",
    fontSize: 12,
    marginTop: 4,
  },
  emptyContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 25,
    alignItems: "center",
    marginTop: 25,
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
  studentInfo: {
    flex: 1,
    marginLeft: 11,
  },
  studentName: {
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
  pending: {
    backgroundColor: "#C18A35",
  },
  accepted: {
    backgroundColor: "#74836A",
  },
  rejected: {
    backgroundColor: "#A64B43",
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
  feeBox: {
    backgroundColor: "#EEF1E9",
    borderRadius: 10,
    padding: 13,
    marginTop: 13,
  },
  feeLabel: {
    color: "#79695B",
    fontSize: 12,
  },
  feeAmount: {
    color: "#493B32",
    fontSize: 19,
    fontWeight: "bold",
    marginTop: 5,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  rejectButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#A64B43",
    borderRadius: 9,
    padding: 12,
    alignItems: "center",
  },
  rejectText: {
    color: "#A64B43",
    fontWeight: "bold",
  },
  acceptButton: {
    flex: 1.5,
    backgroundColor: "#74836A",
    borderRadius: 9,
    padding: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  center: {
    flex: 1,
    backgroundColor: "#F6F0E6",
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },
  backButton: {
    backgroundColor: "#74836A",
    borderRadius: 9,
    padding: 13,
    paddingHorizontal: 25,
    marginTop: 18,
  },
});
