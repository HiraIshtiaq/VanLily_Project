import { FontAwesome } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Header from "../../components/Header";
import { useDriver } from "../../hooks/useDriver";
import { Colors, Radius, Shadows } from "../../constants/design";

const EMPTY_FORM = {
  name: "",
  pickupTime: "",
  dropTime: "",
  pickupAreas: "",
  dropAreas: "",
};

function areasToText(areas) {
  return Array.isArray(areas) ? areas.join(", ") : "";
}

function areasFromText(text) {
  return text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function DriverSchools() {
  const router = useRouter();
  const { driver, addSchool, updateSchool, removeSchool, refresh } =
    useDriver();

  // Refresh when returning from the map picker so saved coordinates show.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const schools = driver?.schools || [];

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  }

  function openEdit(school) {
    setEditing(school);
    setForm({
      name: school.name,
      pickupTime: school.pickupTime,
      dropTime: school.dropTime,
      pickupAreas: areasToText(school.pickupAreas),
      dropAreas: areasToText(school.dropAreas),
    });
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  }

  function setField(key, value) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function handleSave() {
    if (!form.name.trim()) {
      Alert.alert("School Name Required", "Please enter the school name.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      pickupTime: form.pickupTime.trim(),
      dropTime: form.dropTime.trim(),
      pickupAreas: areasFromText(form.pickupAreas),
      dropAreas: areasFromText(form.dropAreas),
    };

    setSaving(true);
    try {
      if (editing) {
        await updateSchool(editing, payload);
      } else {
        await addSchool(payload);
      }
      closeForm();
    } catch {
      Alert.alert(
        "Could Not Save",
        "Something went wrong while saving the school. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  function handleRemove(school) {
    Alert.alert(
      "Remove School",
      `Remove ${school.name} from your service? Parents will no longer see this school for your van.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await removeSchool(school);
            } catch {
              Alert.alert("Error", "Could not remove the school. Try again.");
            }
          },
        },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerWrap}>
        <Header title="My Schools" onBack={() => router.back()} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.subtitle}>
          Schools you serve. Parents only see drivers that serve their child’s
          school.
        </Text>

        {schools.length === 0 && !showForm ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}>
              <FontAwesome
                name="graduation-cap"
                size={26}
                color={Colors.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>No Schools Yet</Text>
            <Text style={styles.emptyText}>
              Add the schools your van serves so parents can find you.
            </Text>
          </View>
        ) : null}

        {schools.map((school) => (
          <View key={school.schoolId} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.schoolIcon}>
                <FontAwesome
                  name="graduation-cap"
                  size={18}
                  color={Colors.primaryDark}
                />
              </View>
              <View style={styles.schoolInfo}>
                <Text style={styles.schoolName}>{school.name}</Text>
                <Text style={styles.schoolMeta}>
                  Pickup: {school.pickupTime || "—"} · Drop:{" " }
                  {school.dropTime || "—"}
                </Text>
              </View>
            </View>

            {school.pickupAreas?.length > 0 ? (
              <Text style={styles.areas}>
                Pickup areas: {school.pickupAreas.join(", ")}
              </Text>
            ) : null}
            {school.dropAreas?.length > 0 ? (
              <Text style={styles.areas}>
                Drop-off areas: {school.dropAreas.join(", ")}
              </Text>
            ) : null}

            <View style={styles.actions}>
              <Pressable
                style={({ pressed }) => [
                  styles.actionButton,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  router.push({
                    pathname: "/location-picker",
                    params: { mode: "school", schoolId: school.schoolId },
                  })
                }
              >
                <FontAwesome name="map-marker" size={13} color={Colors.ink} />
                <Text style={styles.actionText}>
                  {school.latitude != null ? "Location ✓" : "Set Location"}
                </Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.actionButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => openEdit(school)}
              >
                <FontAwesome name="pencil" size={13} color={Colors.ink} />
                <Text style={styles.actionText}>Edit</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.removeButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => handleRemove(school)}
              >
                <FontAwesome name="trash" size={13} color={Colors.danger} />
                <Text style={[styles.actionText, styles.removeText]}>
                  Remove
                </Text>
              </Pressable>
            </View>
          </View>
        ))}

        {showForm ? (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>
              {editing ? "Edit School" : "Add School"}
            </Text>

            <Text style={styles.label}>School Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. City Grammar School"
              placeholderTextColor={Colors.faint}
              value={form.name}
              onChangeText={(value) => setField("name", value)}
            />

            <Text style={styles.label}>Pickup Time</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 7:00 AM"
              placeholderTextColor={Colors.faint}
              value={form.pickupTime}
              onChangeText={(value) => setField("pickupTime", value)}
            />

            <Text style={styles.label}>Drop-off Time</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 2:00 PM"
              placeholderTextColor={Colors.faint}
              value={form.dropTime}
              onChangeText={(value) => setField("dropTime", value)}
            />

            <Text style={styles.label}>Pickup Areas (comma separated)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Main Gate, Block A"
              placeholderTextColor={Colors.faint}
              value={form.pickupAreas}
              onChangeText={(value) => setField("pickupAreas", value)}
            />

            <Text style={styles.label}>Drop-off Areas (comma separated)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. School Gate, Parking"
              placeholderTextColor={Colors.faint}
              value={form.dropAreas}
              onChangeText={(value) => setField("dropAreas", value)}
            />

            <View style={styles.formActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.pressed,
                ]}
                onPress={closeForm}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.saveButton,
                  (pressed || saving) && styles.pressed,
                ]}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={styles.saveText}>
                  {saving ? "Saving…" : editing ? "Save Changes" : "Add School"}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            style={({ pressed }) => [
              styles.addButton,
              pressed && styles.pressed,
            ]}
            onPress={openAdd}
          >
            <FontAwesome name="plus" size={15} color={Colors.surface} />
            <Text style={styles.addButtonText}>Add School</Text>
          </Pressable>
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
  subtitle: {
    color: Colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    marginBottom: 18,
  },
  pressed: {
    opacity: 0.85,
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: "center",
    marginTop: 20,
    ...Shadows.card,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.ink,
  },
  emptyText: {
    color: Colors.muted,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 14,
    ...Shadows.card,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  schoolIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  schoolInfo: {
    flex: 1,
    marginLeft: 12,
  },
  schoolName: {
    fontSize: 15.5,
    fontWeight: "700",
    color: Colors.ink,
  },
  schoolMeta: {
    fontSize: 12,
    color: Colors.muted,
    marginTop: 4,
  },
  areas: {
    fontSize: 12,
    color: Colors.muted,
    marginTop: 8,
    lineHeight: 18,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSoft,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 9,
    paddingHorizontal: 16,
    backgroundColor: Colors.surface,
  },
  removeButton: {
    borderColor: Colors.danger,
  },
  actionText: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.ink,
  },
  removeText: {
    color: Colors.danger,
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    marginTop: 8,
    marginBottom: 14,
    ...Shadows.card,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.ink,
    marginBottom: 6,
  },
  label: {
    color: Colors.ink,
    fontWeight: "700",
    fontSize: 13,
    marginTop: 14,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 13,
    color: Colors.ink,
    fontSize: 14,
  },
  formActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 13,
    alignItems: "center",
    backgroundColor: Colors.surface,
  },
  cancelText: {
    color: Colors.ink,
    fontWeight: "700",
    fontSize: 14,
  },
  saveButton: {
    flex: 1.5,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 13,
    alignItems: "center",
  },
  saveText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 15,
    marginTop: 6,
  },
  addButtonText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14.5,
  },
});
