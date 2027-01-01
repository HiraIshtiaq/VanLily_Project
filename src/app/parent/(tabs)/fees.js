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
import { useFee } from "../../../hooks/useFee";
import { useParent } from "../../../hooks/useParent";
import { Colors, Radius, Shadows } from "../../../constants/design";

export default function ParentFees() {
  const { childrenList } = useParent();
  const { fees, submitFee, refresh } = useFee();
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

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

  async function handleSubmit(child, fee) {
    const saved = await submitFee({
      childId: child.id,
      month: fee.month,
    });

    if (!saved) {
      Alert.alert(
        "Not Submitted",
        "Your payment could not be submitted. Check your connection and try again.",
      );
      return;
    }

    Alert.alert(
      "Payment Submitted",
      "Your payment has been submitted. The driver will confirm once the payment is received.",
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.title}>Fee Management</Text>
        <Text style={styles.subtitle}>
          Submit and track your children’s van fees
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <FontAwesome name="money" size={20} color={Colors.onDarkMuted} />
        </View>
        <Text style={styles.summaryLabel}>Total Outstanding Fees</Text>
        <Text style={styles.summaryAmount}>
          Rs. {totalPending.toLocaleString("en-PK")}
        </Text>
        <Text style={styles.summaryNote}>Unpaid and awaiting confirmation</Text>
      </View>

      <Text style={styles.sectionTitle}>Children’s Fees</Text>

      {childrenList.map((child) => {
        const childFees = fees.filter(
          (fee) => String(fee.childId) === String(child.id),
        );

        const latestFee = childFees.find((fee) => fee.month === currentMonth);
        const previousFees = childFees.filter(
          (fee) => fee.month !== currentMonth,
        );

        return (
          <View key={child.id} style={styles.feeCard}>
            <View style={styles.childHeader}>
              <View style={styles.avatar}>
                <FontAwesome name="user" size={18} color={Colors.primaryDark} />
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
                  <Text style={[styles.value, styles.amountValue]}>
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
                  <View
                    style={[
                      styles.statusPill,
                      latestFee.status === "Paid"
                        ? styles.statusPillPaid
                        : latestFee.status === "Pending Confirmation"
                          ? styles.statusPillPending
                          : styles.statusPillUnpaid,
                    ]}
                  >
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
                </View>

                {latestFee.paidDate ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Paid On</Text>
                    <Text style={styles.value}>{latestFee.paidDate}</Text>
                  </View>
                ) : null}

                {latestFee.status === "Paid" ? (
                  <View style={[styles.messageBox, styles.messagePaid]}>
                    <FontAwesome
                      name="check-circle"
                      size={16}
                      color={Colors.primaryDark}
                    />
                    <Text style={styles.messageText}>
                      Fee already paid. No further payment is required.
                    </Text>
                  </View>
                ) : latestFee.status === "Pending Confirmation" ? (
                  <View style={[styles.messageBox, styles.messagePending]}>
                    <FontAwesome
                      name="clock-o"
                      size={16}
                      color={Colors.accent}
                    />
                    <Text style={styles.messageText}>
                      Payment submitted. Waiting for driver confirmation.
                    </Text>
                  </View>
                ) : (
                  <Pressable
                    style={({ pressed }) => [
                      styles.submitButton,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => handleSubmit(child, latestFee)}
                  >
                    <FontAwesome
                      name="credit-card"
                      size={15}
                      color={Colors.surface}
                    />
                    <Text style={styles.submitText}>Submit Payment</Text>
                  </Pressable>
                )}
              </>
            ) : (
              <View style={styles.messageBox}>
                <FontAwesome
                  name="info-circle"
                  size={16}
                  color={Colors.muted}
                />
                <Text style={styles.messageText}>
                  No fee record yet. A fee will appear here after the driver
                  accepts the transport request.
                </Text>
              </View>
            )}

            {previousFees.length > 0 ? (
              <>
                <View style={styles.divider} />
                <Text style={styles.historyTitle}>Payment History</Text>

                {previousFees.map((fee) => {
                  const paid = fee.status === "Paid";
                  const waiting = fee.status === "Pending Confirmation";

                  return (
                    <View key={fee.id} style={styles.historyItem}>
                      <View style={styles.historyRow}>
                        <View style={styles.historyInfo}>
                          <Text style={styles.value}>{fee.month}</Text>
                          <Text style={styles.historyNote}>
                            Rs. {Number(fee.amount).toLocaleString("en-PK")}
                            {fee.paidDate
                              ? ` · Paid on ${fee.paidDate}`
                              : ` · Due ${fee.dueDate || "Not specified"}`}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.statusPill,
                            paid
                              ? styles.statusPillPaid
                              : waiting
                                ? styles.statusPillPending
                                : styles.statusPillUnpaid,
                          ]}
                        >
                          <Text
                            style={[
                              styles.status,
                              paid
                                ? styles.paid
                                : waiting
                                  ? styles.confirmation
                                  : styles.unpaid,
                            ]}
                          >
                            {fee.status === "Pending" ? "Unpaid" : fee.status}
                          </Text>
                        </View>
                      </View>

                      {!paid && !waiting ? (
                        <Pressable
                          style={({ pressed }) => [
                            styles.submitButton,
                            pressed && styles.pressed,
                          ]}
                          onPress={() => handleSubmit(child, fee)}
                        >
                          <FontAwesome
                            name="credit-card"
                            size={15}
                            color={Colors.surface}
                          />
                          <Text style={styles.submitText}>Submit Payment</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  );
                })}
              </>
            ) : null}
          </View>
        );
      })}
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
  header: {
    paddingBottom: 22,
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
  summaryCard: {
    backgroundColor: Colors.ink,
    borderRadius: Radius.lg,
    padding: 22,
    marginBottom: 26,
    ...Shadows.raised,
  },
  summaryIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  summaryLabel: {
    fontSize: 13,
    color: Colors.onDarkMuted,
    fontWeight: "500",
  },
  summaryAmount: {
    fontSize: 30,
    fontWeight: "800",
    color: Colors.surface,
    marginTop: 8,
    letterSpacing: -0.5,
  },
  summaryNote: {
    fontSize: 11.5,
    color: Colors.onDarkMuted,
    marginTop: 6,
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
  childHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  childInfo: {
    flex: 1,
    marginLeft: 11,
  },
  childName: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.ink,
  },
  school: {
    fontSize: 11.5,
    color: Colors.muted,
    marginTop: 3,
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
  statusPill: {
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillPaid: {
    backgroundColor: Colors.primarySoft,
  },
  statusPillPending: {
    backgroundColor: Colors.accentSoft,
  },
  statusPillUnpaid: {
    backgroundColor: Colors.dangerSoft,
  },
  status: {
    fontSize: 11,
    fontWeight: "700",
  },
  paid: {
    color: Colors.primaryDark,
  },
  unpaid: {
    color: Colors.danger,
  },
  confirmation: {
    color: Colors.accent,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    marginTop: 8,
  },
  pressed: {
    opacity: 0.85,
  },
  submitText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14,
  },
  messageBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primarySoft,
    padding: 13,
    borderRadius: Radius.sm,
    marginTop: 12,
    gap: 9,
  },
  messagePaid: {
    backgroundColor: Colors.primarySoft,
  },
  messagePending: {
    backgroundColor: Colors.accentSoft,
  },
  messageText: {
    flex: 1,
    color: Colors.ink,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.ink,
  },
  historyItem: {
    marginTop: 12,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  historyInfo: {
    flex: 1,
  },
  historyNote: {
    fontSize: 11.5,
    color: Colors.muted,
    marginTop: 3,
  },
  bottomSpace: {
    height: 30,
  },
});
