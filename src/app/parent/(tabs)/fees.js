import { FontAwesome } from "@expo/vector-icons";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFee } from "../../../hooks/useFee";
import { useParent } from "../../../hooks/useParent";

export default function ParentFees() {
  const { childrenList } = useParent();
  const { fees, submitFee } = useFee();
  const [refresh, setRefresh] = useState(false);

  const currentMonth = new Date().toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const totalPending = fees
    .filter(
      (fee) =>
        fee.status === "Unpaid" ||
        fee.status === "Pending Confirmation" ||
        fee.status === "Pending",
    )
    .reduce((total, fee) => total + Number(fee.amount), 0);

  function handleSubmit(child, fee) {
    submitFee({
      childId: child.id,
      month: fee.month,
    });

    setRefresh((previous) => !previous);

    Alert.alert(
      "Payment Submitted",
      "Your payment has been submitted. The driver will confirm once the payment is received.",
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Fee Management</Text>
        <Text style={styles.subtitle}>
          Submit and track your children's van fees
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total Outstanding Fees</Text>
        <Text style={styles.summaryAmount}>
          Rs. {totalPending.toLocaleString("en-PK")}
        </Text>
        <Text style={styles.summaryNote}>Unpaid and awaiting confirmation</Text>
      </View>

      <Text style={styles.sectionTitle}>Children's Fees</Text>

      {childrenList.map((child) => {
        const childFees = fees.filter(
          (fee) =>
            String(fee.childId) === String(child.id) &&
            fee.month === currentMonth,
        );

        const latestFee = childFees[0];

        return (
          <View key={child.id} style={styles.feeCard}>
            <View style={styles.childHeader}>
              <View style={styles.avatar}>
                <FontAwesome name="user" size={20} color="#74836A" />
              </View>

              <View style={styles.childInfo}>
                <Text style={styles.childName}>{child.name}</Text>
                <Text style={styles.school}>{child.school}</Text>
              </View>
            </View>

            {latestFee ? (
              <>
                <View style={styles.divider} />

                <View style={styles.detailRow}>
                  <Text style={styles.label}>Fee Month</Text>
                  <Text style={styles.value}>{latestFee.month}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.label}>Amount</Text>
                  <Text style={styles.value}>
                    Rs. {Number(latestFee.amount).toLocaleString("en-PK")}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.label}>Due Date</Text>
                  <Text style={styles.value}>
                    {latestFee.dueDate || "Not specified"}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.label}>Status</Text>
                  <Text
                    style={[
                      styles.status,
                      latestFee.status === "Paid"
                        ? styles.paid
                        : latestFee.status === "Pending Confirmation"
                          ? styles.confirmation
                          : styles.unpaid,
                    ]}
                  >
                    {latestFee.status === "Pending"
                      ? "Unpaid"
                      : latestFee.status}
                  </Text>
                </View>

                {latestFee.paidDate ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Paid On</Text>
                    <Text style={styles.value}>{latestFee.paidDate}</Text>
                  </View>
                ) : null}

                {latestFee.status === "Paid" ? (
                  <View style={styles.messageBox}>
                    <FontAwesome
                      name="check-circle"
                      size={16}
                      color="#74836A"
                    />
                    <Text style={styles.messageText}>
                      Fee already paid. No further payment is required.
                    </Text>
                  </View>
                ) : latestFee.status === "Pending Confirmation" ? (
                  <View style={styles.messageBox}>
                    <FontAwesome name="clock-o" size={16} color="#C18A35" />
                    <Text style={styles.messageText}>
                      Payment submitted. Waiting for driver confirmation.
                    </Text>
                  </View>
                ) : (
                  <Pressable
                    style={styles.submitButton}
                    onPress={() => handleSubmit(child, latestFee)}
                  >
                    <Text style={styles.submitText}>Submit Payment</Text>
                  </Pressable>
                )}
              </>
            ) : (
              <View style={styles.messageBox}>
                <FontAwesome name="info-circle" size={16} color="#79695B" />
                <Text style={styles.messageText}>
                  No fee record yet. A fee will appear here after the driver
                  accepts the transport request.
                </Text>
              </View>
            )}
          </View>
        );
      })}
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
  summaryCard: {
    backgroundColor: "#493B32",
    borderRadius: 16,
    padding: 20,
    marginBottom: 25,
  },
  summaryLabel: {
    fontSize: 13,
    color: "#E8D9C5",
  },
  summaryAmount: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginTop: 8,
  },
  summaryNote: {
    fontSize: 11,
    color: "#E8D9C5",
    marginTop: 5,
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
  childHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
  },
  childInfo: {
    flex: 1,
    marginLeft: 10,
  },
  childName: {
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
  submitButton: {
    backgroundColor: "#74836A",
    borderRadius: 10,
    padding: 13,
    alignItems: "center",
    marginTop: 5,
  },
  submitText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 13,
  },
  messageBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF1E9",
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
    gap: 8,
  },
  messageText: {
    flex: 1,
    color: "#493B32",
    fontSize: 11,
    lineHeight: 17,
  },
});
