import { FontAwesome } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import KeyboardScrollView from "../../../../components/KeyboardScrollView";
import Header from "../../../../components/Header";
import { fetchDriversWithSchools } from "../../../../lib/driverSchools";
import { useParent } from "../../../../hooks/useParent";
import { goBack } from "../../../../lib/goBack";
import { Colors, Radius, Shadows } from "../../../../constants/design";

export default function FindDrivers() {
  const router = useRouter();
  const { childrenList } = useParent();

  const [drivers, setDrivers] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [addingNewChild, setAddingNewChild] = useState(false);
  const [childName, setChildName] = useState("");
  const [className, setClassName] = useState("");
  const [school, setSchool] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const newChildCounter = useRef(0);

  const [loadState, setLoadState] = useState("loading");

  const loadDrivers = useCallback(async () => {
    setLoadState("loading");
    const all = await fetchDriversWithSchools();
    if (all) setDrivers(all);
    setLoadState(all ? "ready" : "failed");
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDrivers();
  }, [loadDrivers]);

  const allSchools = [
    ...new Map(
      drivers
        .flatMap((driver) => driver.schools || [])
        .map((item) => [item.name, { name: item.name, schoolId: item.schoolId }]),
    ).values(),
  ];

  const filteredDrivers = drivers.filter(
    (driver) =>
      driver.availableSeats > 0 &&
      (driver.schools || []).some((item) => item.name === school),
  );

  function selectChild(child) {
    if (selectedChild?.id === child.id && !addingNewChild) {
      setSelectedChild(null);
      setChildName("");
      setClassName("");
      setSchool("");
      setSchoolId("");
    } else {
      setSelectedChild(child);
      setAddingNewChild(false);
      setChildName(child.name);
      setClassName(child.className || "");
      setSchool(child.school || "");
      setSchoolId(child.schoolId || "");
    }
  }

  function addNewChild() {
    if (addingNewChild) {
      setAddingNewChild(false);
      setChildName("");
      setClassName("");
      setSchool("");
      setSchoolId("");
    } else {
      setAddingNewChild(true);
      setSelectedChild(null);
      setChildName("");
      setClassName("");
      setSchool("");
      setSchoolId("");
    }
  }

  function openDriver(driver) {
    if (!childName.trim() || !className.trim() || !school) {
      return;
    }

    const resolvedSchoolId =
      schoolId ||
      drivers
        .flatMap((item) => item.schools || [])
        .find((item) => item.name === school)?.schoolId ||
      "";

    router.navigate({
      pathname: `/parent/find-drivers/${driver.id}`,
      params: {
        childId: selectedChild
          ? String(selectedChild.id)
          : `NEW-${(newChildCounter.current += 1)}`,
        childName: childName.trim(),
        className: className.trim(),
        school,
        schoolId: resolvedSchoolId,
        isNewChild: addingNewChild ? "true" : "false",
      },
    });
  }

  const childSelected = selectedChild !== null || addingNewChild;

  const childDetailsSelected =
    childSelected &&
    childName.trim().length > 0 &&
    className.trim().length > 0 &&
    school.length > 0;

  return (
    <View style={styles.container}>
      <View style={styles.headerWrap}>
        <Header title="Find Drivers" onBack={goBack} />
      </View>

      <KeyboardScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.subtitle}>
          Select your child, school and class to find suitable drivers.
        </Text>

        <Text style={styles.heading}>Select Existing Child</Text>

        {childrenList.map((child) => (
          <Pressable
            key={child.id}
            style={({ pressed }) => [
              styles.childOption,
              selectedChild?.id === child.id &&
                !addingNewChild &&
                styles.selectedOption,
              pressed && styles.pressed,
            ]}
            onPress={() => selectChild(child)}
          >
            <View style={styles.childOptionLeft}>
              <View style={styles.childAvatar}>
                <FontAwesome
                  name="user"
                  size={16}
                  color={Colors.primaryDark}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{child.name}</Text>

                <Text style={styles.detail}>
                  {child.className} · {child.school}
                </Text>
              </View>
            </View>

            <FontAwesome
              name={
                selectedChild?.id === child.id && !addingNewChild
                  ? "check-circle"
                  : "circle-o"
              }
              size={21}
              color={
                selectedChild?.id === child.id && !addingNewChild
                  ? Colors.primary
                  : Colors.border
              }
            />
          </Pressable>
        ))}

        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            addingNewChild && styles.addButtonActive,
            pressed && styles.pressed,
          ]}
          onPress={addNewChild}
        >
          <FontAwesome
            name={addingNewChild ? "times" : "user-plus"}
            size={16}
            color={addingNewChild ? Colors.danger : Colors.primaryDark}
          />

          <Text
            style={[
              styles.addButtonText,
              addingNewChild && styles.addButtonTextActive,
            ]}
          >
            {addingNewChild ? "Cancel New Child" : "Add New Child"}
          </Text>
        </Pressable>

        {childSelected && (
          <View style={styles.form}>
            {addingNewChild && (
              <>
                <Text style={styles.label}>Child Name *</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter child's name"
                  placeholderTextColor={Colors.faint}
                  value={childName}
                  onChangeText={setChildName}
                />
              </>
            )}

            <Text style={styles.label}>Class *</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter class"
              placeholderTextColor={Colors.faint}
              value={className}
              onChangeText={setClassName}
            />

            <Text style={styles.label}>Select School *</Text>

            {loadState === "loading" ? (
              <ActivityIndicator color={Colors.primaryDark} />
            ) : loadState === "failed" ? (
              <Pressable onPress={loadDrivers} hitSlop={8}>
                <Text style={styles.detail}>
                  Could not load the schools. Tap to try again.
                </Text>
              </Pressable>
            ) : allSchools.length === 0 ? (
              <Text style={styles.detail}>
                No driver has added a school yet.
              </Text>
            ) : null}

            {allSchools.map((item) => (
              <Pressable
                key={item.name}
                style={({ pressed }) => [
                  styles.childOption,
                  school === item.name && styles.selectedOption,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  setSchool(item.name);
                  setSchoolId(item.schoolId || "");
                }}
              >
                <View style={styles.childOptionLeft}>
                  <View style={styles.schoolIcon}>
                    <FontAwesome
                      name="graduation-cap"
                      size={15}
                      color={Colors.primaryDark}
                    />
                  </View>
                  <Text style={styles.name}>{item.name}</Text>
                </View>

                <FontAwesome
                  name={school === item.name ? "check-circle" : "circle-o"}
                  size={21}
                  color={school === item.name ? Colors.primary : Colors.border}
                />
              </Pressable>
            ))}
          </View>
        )}

        {childDetailsSelected && (
          <>
            <Text style={styles.heading}>Available Drivers</Text>
            <Text style={styles.driversHint}>
              {filteredDrivers.length} driver
              {filteredDrivers.length === 1 ? "" : "s"} found for {school}
            </Text>

            {filteredDrivers.length === 0 ? (
              <View style={styles.emptyBox}>
                <FontAwesome name="car" size={24} color={Colors.muted} />
                <Text style={styles.emptyText}>
                  No drivers are currently available for this school.
                </Text>
              </View>
            ) : (
              filteredDrivers.map((driver) => (
                <Pressable
                  key={driver.id}
                  style={({ pressed }) => [
                    styles.card,
                    pressed && styles.cardPressed,
                  ]}
                  onPress={() => openDriver(driver)}
                >
                  <View style={styles.topRow}>
                    {driver.avatarUrl ? (
                      <Image
                        source={{ uri: driver.avatarUrl }}
                        style={styles.driverAvatar}
                        contentFit="cover"
                      />
                    ) : (
                      <View style={styles.iconBox}>
                        <FontAwesome
                          name="user"
                          size={20}
                          color={Colors.primaryDark}
                        />
                      </View>
                    )}

                    <View style={styles.driverInfo}>
                      <Text style={styles.name}>{driver.name}</Text>

                      <Text style={styles.detail}>Van: {driver.van}</Text>
                    </View>

                    <View style={styles.seatsPill}>
                      <Text style={styles.seatsText}>
                        {driver.availableSeats} seats
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.detailRow}>
                    <FontAwesome name="phone" size={13} color={Colors.muted} />
                    <Text style={styles.detailInline}>
                      {driver.phone}
                    </Text>
                  </View>

                  {driver.schools
                    .filter((item) => item.name === school)
                    .map((item) => (
                      <View key={item.name}>
                        <View style={styles.detailRow}>
                          <FontAwesome
                            name="clock-o"
                            size={13}
                            color={Colors.muted}
                          />
                          <Text style={styles.detailInline}>
                            Pickup: {item.pickupTime || "Not provided"}
                          </Text>
                        </View>

                        <View style={styles.detailRow}>
                          <FontAwesome
                            name="flag-checkered"
                            size={13}
                            color={Colors.muted}
                          />
                          <Text style={styles.detailInline}>
                            Drop-off: {item.dropTime || "Not provided"}
                          </Text>
                        </View>
                      </View>
                    ))}

                  <View style={styles.viewProfileRow}>
                    <Text style={styles.viewProfile}>View Driver Details</Text>
                    <FontAwesome
                      name="angle-right"
                      size={16}
                      color={Colors.primaryDark}
                    />
                  </View>
                </Pressable>
              ))
            )}
          </>
        )}

        <View style={{ height: 30 }} />
      </KeyboardScrollView>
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
    marginBottom: 20,
    marginTop: 2,
  },
  heading: {
    color: Colors.ink,
    fontSize: 17,
    fontWeight: "800",
    marginTop: 20,
    marginBottom: 12,
    letterSpacing: -0.1,
  },
  driversHint: {
    color: Colors.faint,
    fontSize: 12,
    marginTop: -8,
    marginBottom: 12,
  },
  pressed: {
    opacity: 0.8,
  },
  childOption: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 13,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectedOption: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
    backgroundColor: Colors.surfaceTint,
  },
  childOptionLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  childAvatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  schoolIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    color: Colors.ink,
    fontWeight: "700",
    fontSize: 14.5,
  },
  detail: {
    color: Colors.muted,
    fontSize: 12.5,
    marginTop: 4,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    padding: 14,
    marginTop: 4,
  },
  addButtonActive: {
    backgroundColor: Colors.dangerSoft,
  },
  addButtonText: {
    color: Colors.ink,
    fontWeight: "700",
    fontSize: 14,
  },
  addButtonTextActive: {
    color: Colors.danger,
  },
  form: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginTop: 16,
    ...Shadows.card,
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
    padding: 14,
    color: Colors.ink,
    fontSize: 14,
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
  cardPressed: {
    transform: [{ scale: 0.985 }],
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  driverAvatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
  },
  driverInfo: {
    flex: 1,
    marginLeft: 12,
  },
  seatsPill: {
    backgroundColor: Colors.primaryTint,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  seatsText: {
    color: Colors.primaryDark,
    fontSize: 11,
    fontWeight: "800",
  },
  cardDivider: {
    height: 1,
    backgroundColor: Colors.borderSoft,
    marginVertical: 12,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 7,
  },
  detailInline: {
    color: Colors.muted,
    fontSize: 12.5,
    flex: 1,
  },
  viewProfileRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
    marginTop: 13,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSoft,
  },
  viewProfile: {
    color: Colors.primaryDark,
    fontWeight: "700",
    fontSize: 12.5,
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 26,
    alignItems: "center",
    marginTop: 10,
    gap: 12,
    ...Shadows.card,
  },
  emptyText: {
    color: Colors.muted,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 20,
  },
});
