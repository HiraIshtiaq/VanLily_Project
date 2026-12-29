import { FontAwesome } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDriver } from "../../../hooks/useDriver";
import { useFee } from "../../../hooks/useFee";
import { Colors, Radius, Shadows } from "../../../constants/design";

export default function DriverFees() {
  const insets = useSafeAreaInsets();
  const { driver } = useDriver();
  const { getDriverFees, confirmFee, refresh } = useFee();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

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
          onPress: async () => {
            const saved = await confirmFee(fee.id);
            Alert.alert(
              saved ? "Payment Confirmed" : "Not Confirmed",
              saved
                ? "The fee status is now Paid."
                : "The payment could not be confirmed. Check your connection and try again.",
            );
          },
        },
      ],
    );
  }

  function getStatusMeta(status) {
    if (status === "Paid") {
      return { label: "Paid", color: Colors.primary, bg: Colors.primarySoft };
    }
    if (status === "Pending Confirmation") {
      return { label: "Pending Confirmation", color: Colors.accent, bg: Colors.accentSoft };
    }
    return { label: "Unpaid", color: Colors.danger, bg: Colors.dangerSoft };
  }

  if (!driver) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Driver account not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Fee Management</Text>
      <Text style={styles.subtitle}>
        Review payments and confirm received fees
      </Text>

      <View style={styles.summaryContainer}>
        <View style={[styles.summaryCard, styles.summaryReceived]}>
          <FontAwesome name="check-circle" size={16} color={Colors.primary} />
          <Text style={styles.summaryLabel}>Received</Text>
          <Text style={styles.summaryAmount}>
            Rs. {totalReceived.toLocaleString("en-PK")}
          </Text>
        </View>

        <View style={[styles.summaryCard, styles.summaryUnpaid]}>
          <FontAwesome name="clock-o" size={16} color={Colors.danger} />
          <Text style={styles.summaryLabel}>Unpaid</Text>
          <Text style={styles.summaryAmount}>
            Rs. {totalUnpaid.toLocaleString("en-PK")}
          </Text>
        </View>

        <View style={[styles.summaryCard, styles.summaryPending]}>
          <FontAwesome name="hourglass-half" size={16} color={Colors.accent} />
          <Text style={styles.summaryLabel}>Awaiting</Text>
          <Text style={styles.summaryAmount}>
            Rs. {totalPending.toLocaleString("en-PK")}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Student Fee Records</Text>

      {fees.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <FontAwesome name="money" size={24} color={Colors.muted} />
          </View>
          <Text style={styles.emptyText}>No fee records available yet.</Text>
        </View>
      ) : (
        fees.map((fee) => {
          const meta = getStatusMeta(fee.status);

          return (
            <View key={fee.id} style={styles.feeCard}>
              <View style={styles.studentHeader}>
                <View style={styles.iconContainer}>
                  <FontAwesome
                    name="user"
                    size={17}
                    color={Colors.primaryDark}
                  />
                </View>

                <View style={styles.studentInfo}>
                  <Text style={styles.studentName}>{fee.childName}</Text>
                  <Text style={styles.school}>{fee.school}</Text>
                </View>

                <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
                  <Text style={[styles.statusText, { color: meta.color }]}>
                    {meta.label}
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
                <Text style={[styles.value, styles.amountValue]}>
                  Rs. {Number(fee.amount).toLocaleString("en-PK")}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.label}>Due Date</Text>
                <Text style={styles.value}>{fee.dueDate || "Not specified"}</Text>
              </View>

              {fee.status === "Pending Confirmation" ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.confirmButton,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => handleConfirm(fee)}
                >
                  <FontAwesome
                    name="check-circle"
                    size={15}
                    color={Colors.surface}
                  />
                  <Text style={styles.confirmText}>Confirm Received</Text>
                </Pressable>
              ) : fee.status === "Paid" ? (
                <View style={[styles.messageBox, styles.messagePaid]}>
                  <FontAwesome
                    name="check-circle"
                    size={15}
                    color={Colors.primaryDark}
                  />
                  <Text style={styles.messageText}>
                    Payment received and confirmed.
                  </Text>
                </View>
              ) : (
                <View style={[styles.messageBox, styles.messagePending]}>
                  <FontAwesome name="clock-o" size={15} color={Colors.accent} />
                  <Text style={styles.messageText}>
                    Waiting for parent to submit payment.
                  </Text>
                </View>
              )}
            </View>
          );
        })
      )}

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
    paddingBottom: 24,
  },
  title: {
    fontSize: 25,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.muted,
    marginTop: 7,
  },
  summaryContainer: {
    flexDirection: "row",
    gap: 10,
    marginTop: 22,
    marginBottom: 28,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 13,
    ...Shadows.card,
  },
  summaryReceived: {
    borderTopWidth: 3,
    borderTopColor: Colors.primary,
  },
  summaryUnpaid: {
    borderTopWidth: 3,
    borderTopColor: Colors.danger,
  },
  summaryPending: {
    borderTopWidth: 3,
    borderTopColor: Colors.accent,
  },
  summaryLabel: {
    fontSize: 10.5,
    color: Colors.muted,
    fontWeight: "700",
    marginTop: 10,
  },
  summaryAmount: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.ink,
    marginTop: 6,
    letterSpacing: -0.3,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.ink,
    marginBottom: 14,
    letterSpacing: -0.2,
  },
  feeCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 16,
    ...Shadows.card,
  },
  studentHeader: {
    flexWrap: "wrap",
    rowGap: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  studentInfo: {
    minWidth: 130,
    flex: 1,
    marginLeft: 11,
  },
  studentName: {
    fontSize: 14.5,
    fontWeight: "700",
    color: Colors.ink,
  },
  school: {
    fontSize: 11.5,
    color: Colors.muted,
    marginTop: 3,
  },
  statusPill: {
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
    marginVertical: 14,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 11,
  },
  label: {
    fontSize: 12.5,
    color: Colors.muted,
  },
  value: {
    fontSize: 12.5,
    color: Colors.ink,
    fontWeight: "600",
  },
  amountValue: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.primaryDark,
  },
  pressed: {
    opacity: 0.85,
  },
  confirmButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    marginTop: 8,
  },
  confirmText: {
    color: Colors.surface,
    fontSize: 13.5,
    fontWeight: "700",
  },
  messageBox: {
    borderRadius: Radius.md,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 8,
  },
  messagePaid: {
    backgroundColor: Colors.primarySoft,
  },
  messagePending: {
    backgroundColor: Colors.accentSoft,
  },
  messageText: {
    color: Colors.ink,
    fontSize: 12,
    flex: 1,
    lineHeight: 17,
    fontWeight: "500",
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 34,
    paddingHorizontal: 26,
    alignItems: "center",
    gap: 12,
    ...Shadows.card,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  bottomSpace: {
    height: 30,
  },
});
