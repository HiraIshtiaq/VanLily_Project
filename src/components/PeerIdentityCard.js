import { FontAwesome } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { supabase } from "../lib/supabase";
import { Colors, Radius, Shadows } from "../constants/design";

// Shows the CNIC NUMBER of the other party in a transport assignment
// (driver sees parent, parent sees driver). Access is enforced
// server-side by the get_peer_cnic RPC — unrelated users get nothing.
export default function PeerIdentityCard({ targetUserId, title, subtitle }) {
  const [cnicNumber, setCnicNumber] = useState(null);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!targetUserId) {
        setCnicNumber(null);
        return;
      }

      const { data, error } = await supabase.rpc("get_peer_cnic", {
        target: targetUserId,
      });

      if (!active) return;

      if (error) {
        console.warn("Could not load peer CNIC:", error.message);
        setCnicNumber(null);
        return;
      }

      const row = Array.isArray(data) ? data[0] : data;
      setCnicNumber(row?.cnic_number || null);
    }

    load();
    return () => {
      active = false;
    };
  }, [targetUserId]);

  if (!cnicNumber) return null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconWrap}>
          <FontAwesome name="id-card" size={17} color={Colors.primaryDark} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
      </View>

      <View style={styles.cnicRow}>
        <Text style={styles.cnicLabel}>CNIC Number</Text>
        <Text style={styles.cnicValue}>{cnicNumber}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 17,
    marginBottom: 20,
    ...Shadows.card,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 8,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 15.5,
    fontWeight: "800",
    color: Colors.ink,
    letterSpacing: -0.1,
  },
  subtitle: {
    color: Colors.muted,
    fontSize: 11.5,
    marginTop: 2,
  },
  cnicRow: {
    marginTop: 10,
  },
  cnicLabel: {
    color: Colors.muted,
    fontSize: 11,
    fontWeight: "600",
  },
  cnicValue: {
    color: Colors.ink,
    fontSize: 15,
    fontWeight: "800",
    marginTop: 3,
    letterSpacing: 0.4,
  },
});
