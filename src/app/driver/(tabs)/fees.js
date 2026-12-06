import { FontAwesome } from "@expo/vector-icons";
import { useContext } from "react";
import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { AuthContext } from "../../../context/AuthContext";
import { availableDrivers } from "../../../data/drivers";
import { useFee } from "../../../hooks/useFee";

export default function DriverFees() {
  const { user } = useContext(AuthContext);
  const { getDriverFees, confirmFee } = useFee();

  const driver = availableDrivers.find((item) => item.phone === user?.phone);
  const fees = driver ? getDriverFees(driver.phone) : [];

  const receivedFees = fees.filter((fee) => fee.status === "Paid");
  const pendingFees = fees.filter(
    (fee) => fee.status === "Pending Confirmation",
  );
  const unpaidFees = fees.filter(
    (fee) => fee.status === "Unpaid" || fee.status === "Pending",
  );

  const totalReceived = receivedFees.reduce(
    (total, fee) => total + Number(fee.amount),
    0,
  );

  const totalPending = pendingFees.reduce(
    (total, fee) => total + Number(fee.amount),
    0,
  );

  const totalUnpaid = unpaidFees.reduce(
    (total, fee) => total + Number(fee.amount),
    0,
  );

  function handleConfirm(fee) {
    Alert.alert(
      "Confirm Payment",
      `Have you received Rs. ${Number(fee.amount).toLocaleString("en-PK")} from ${fee.childName}'s parent?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: () => {
            confirmFee(fee.id);
            Alert.alert("Payment Confirmed", "The fee status is now Paid.");
          },
        },
      ],
    );
  }

  if (!driver) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Driver account not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Fee Management</Text>
        <Text style={styles.subtitle}>
          Review payments and confirm received fees
        </Text>
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Received</Text>
          <Text style={styles.summaryAmount}>
            Rs. {totalReceived.toLocaleString("en-PK")}
          </Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Unpaid</Text>
          <Text style={styles.summaryAmount}>
            Rs. {totalUnpaid.toLocaleString("en-PK")}
          </Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Awaiting Confirmation</Text>
          <Text style={styles.summaryAmount}>
            Rs. {totalPending.toLocaleString("en-PK")}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Student Fee Records</Text>

      {fees.length === 0 ? (
        <View style={styles.emptyCard}>
          <FontAwesome name="money" size={30} color="#79695B" />
          <Text style={styles.emptyText}>No fee records available yet.</Text>
        </View>
      ) : (
        fees.map((fee) => (
          <View key={fee.id} style={styles.feeCard}>
            <View style={styles.studentHeader}>
              <View style={styles.iconContainer}>
                <FontAwesome name="user" size={18} color="#74836A" />
              </View>

              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>{fee.childName}</Text>
                <Text style={styles.school}>{fee.school}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.label}>Fee Month</Text>
              <Text style={styles.value}>{fee.month}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.label}>Amount</Text>
              <Text style={styles.value}>
                Rs. {Number(fee.amount).toLocaleString("en-PK")}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.label}>Due Date</Text>
              <Text style={styles.value}>{fee.dueDate || "Not specified"}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.label}>Status</Text>
              <Text
                style={[
                  styles.status,
                  fee.status === "Paid"
                    ? styles.paid
                    : fee.status === "Pending Confirmation"
                      ? styles.confirmation
                      : styles.unpaid,
                ]}
              >
                {fee.status === "Pending" ? "Unpaid" : fee.status}
              </Text>
            </View>

            {fee.status === "Pending Confirmation" ? (
              <Pressable
                style={styles.confirmButton}
                onPress={() => handleConfirm(fee)}
              >
                <FontAwesome name="check-circle" size={15} color="#FFFFFF" />
                <Text style={styles.confirmText}>Confirm Received</Text>
              </Pressable>
            ) : fee.status === "Paid" ? (
              <View style={styles.messageBox}>
                <FontAwesome name="check-circle" size={15} color="#74836A" />
                <Text style={styles.messageText}>
                  Payment received and confirmed.
                </Text>
              </View>
            ) : (
              <View style={styles.messageBox}>
                <FontAwesome name="clock-o" size={15} color="#C18A35" />
                <Text style={styles.messageText}>
                  Waiting for parent to submit payment.
                </Text>
              </View>
            )}
          </View>
        ))
      )}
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
    paddingTop: 55,
    paddingBottom: 22,
  },
  title: {
    fontSize: 23,
    fontWeight: "bold",
    color: "#493B32",
  },
  subtitle: {
    fontSize: 13,
    color: "#79695B",
    marginTop: 6,
  },
  summaryContainer: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 25,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: "#493B32",
    borderRadius: 12,
    padding: 11,
  },
  summaryLabel: {
    fontSize: 10,
    color: "#E8D9C5",
  },
  summaryAmount: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#493B32",
    marginBottom: 14,
  },
  feeCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#E8D9C5",
    padding: 16,
    marginBottom: 15,
  },
  studentHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
  },
  studentInfo: {
    flex: 1,
    marginLeft: 10,
  },
  studentName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#493B32",
  },
  school: {
    fontSize: 11,
    color: "#79695B",
    marginTop: 3,
  },
  divider: {
    height: 1,
    backgroundColor: "#E8D9C5",
    marginVertical: 14,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    color: "#79695B",
  },
  value: {
    fontSize: 12,
    color: "#493B32",
    fontWeight: "bold",
  },
  status: {
    fontSize: 12,
    fontWeight: "bold",
  },
  paid: {
    color: "#74836A",
  },
  unpaid: {
    color: "#A64B43",
  },
  confirmation: {
    color: "#C18A35",
  },
  confirmButton: {
    backgroundColor: "#74836A",
    borderRadius: 10,
    padding: 13,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 5,
  },
  confirmText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },
  messageBox: {
    backgroundColor: "#EEF1E9",
    borderRadius: 10,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 5,
  },
  messageText: {
    color: "#493B32",
    fontSize: 11,
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: "#F6F0E6",
    justifyContent: "center",
    alignItems: "center",
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 25,
    alignItems: "center",
    gap: 12,
  },
  emptyText: {
    color: "#79695B",
    fontSize: 13,
  },
});
