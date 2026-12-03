import { FontAwesome } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { parentFees } from "../../../data/fees";

export default function ParentFees() {
  const totalPending = parentFees
    .filter((fee) => fee.status === "Pending")
    .reduce((total, fee) => total + fee.amount, 0);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Fee Management</Text>
        <Text style={styles.subtitle}>Manage van fees for each child</Text>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total Pending Fees</Text>
        <Text style={styles.summaryAmount}>
          Rs. {totalPending.toLocaleString("en-PK")}
        </Text>
        <Text style={styles.summaryNote}>Across all your children</Text>
      </View>

      <Text style={styles.sectionTitle}>Children's Fees</Text>

      {parentFees.map((fee) => (
        <View key={fee.id} style={styles.feeCard}>
          <View style={styles.feeHeader}>
            <View style={styles.avatar}>
              <FontAwesome name="user" size={20} color="#74836A" />
            </View>

            <View style={styles.childInfo}>
              <Text style={styles.childName}>{fee.childName}</Text>
              <Text style={styles.school}>{fee.school}</Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                fee.status === "Paid" ? styles.paidBadge : styles.pendingBadge,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  fee.status === "Paid" ? styles.paidText : styles.pendingText,
                ]}
              >
                {fee.status}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.label}>Fee Month</Text>
            <Text style={styles.value}>{fee.month}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.label}>Amount</Text>
            <Text style={styles.amount}>
              Rs. {fee.amount.toLocaleString("en-PK")}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.label}>Due Date</Text>
            <Text style={styles.value}>{fee.dueDate}</Text>
          </View>

          {fee.status === "Paid" && (
            <View style={styles.detailRow}>
              <Text style={styles.label}>Paid On</Text>
              <Text style={styles.value}>{fee.paidDate}</Text>
            </View>
          )}
        </View>
      ))}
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
  feeHeader: {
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
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  paidBadge: {
    backgroundColor: "#EEF1E9",
  },
  pendingBadge: {
    backgroundColor: "#F8EDE5",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "bold",
  },
  paidText: {
    color: "#74836A",
  },
  pendingText: {
    color: "#A64B43",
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
  amount: {
    fontSize: 13,
    color: "#493B32",
    fontWeight: "bold",
  },
  note: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },
  noteText: {
    fontSize: 11,
    color: "#79695B",
    marginLeft: 8,
    flex: 1,
  },
});
