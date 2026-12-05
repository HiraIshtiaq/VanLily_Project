import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { availableDrivers } from "../../../data/drivers";
import useParent from "../../../hooks/useParent";

export default function FindDrivers() {
  const router = useRouter();
  const { childrenList } = useParent();

  const [selectedChild, setSelectedChild] = useState(null);
  const [addingNewChild, setAddingNewChild] = useState(false);
  const [childName, setChildName] = useState("");
  const [className, setClassName] = useState("");
  const [school, setSchool] = useState("");

  const allSchools = [
    ...new Set(
      availableDrivers.flatMap((driver) =>
        driver.schools.map((item) => item.name),
      ),
    ),
  ];

  const filteredDrivers = availableDrivers.filter(
    (driver) =>
      driver.availableSeats > 0 &&
      driver.schools.some((item) => item.name === school),
  );

  function selectChild(child) {
    if (selectedChild?.id === child.id && !addingNewChild) {
      setSelectedChild(null);
      setChildName("");
      setClassName("");
      setSchool("");
    } else {
      setSelectedChild(child);
      setAddingNewChild(false);
      setChildName(child.name);
      setClassName(child.className || "");
      setSchool(child.school || "");
    }
  }

  function addNewChild() {
    if (addingNewChild) {
      setAddingNewChild(false);
      setChildName("");
      setClassName("");
      setSchool("");
    } else {
      setAddingNewChild(true);
      setSelectedChild(null);
      setChildName("");
      setClassName("");
      setSchool("");
    }
  }

  function openDriver(driver) {
    if (!childName.trim() || !className.trim() || !school) {
      return;
    }

    router.push({
      pathname: `/parent/find-drivers/${driver.id}`,
      params: {
        childId: selectedChild ? String(selectedChild.id) : `NEW-${Date.now()}`,
        childName: childName.trim(),
        className: className.trim(),
        school,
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
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="arrow-left" size={20} color="#493B32" />
        </Pressable>

        <Text style={styles.title}>Find Drivers</Text>

        <View style={{ width: 20 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>
          Select your child, school and class to find suitable drivers.
        </Text>

        <Text style={styles.heading}>Select Existing Child</Text>

        {childrenList.map((child) => (
          <Pressable
            key={child.id}
            style={[
              styles.childOption,
              selectedChild?.id === child.id &&
                !addingNewChild &&
                styles.selectedOption,
            ]}
            onPress={() => selectChild(child)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{child.name}</Text>

              <Text style={styles.detail}>
                {child.className} · {child.school}
              </Text>
            </View>

            <FontAwesome
              name={
                selectedChild?.id === child.id && !addingNewChild
                  ? "check-circle"
                  : "circle-o"
              }
              size={21}
              color="#74836A"
            />
          </Pressable>
        ))}

        <Pressable style={styles.addButton} onPress={addNewChild}>
          <FontAwesome name="user-plus" size={17} color="#74836A" />

          <Text style={styles.addButtonText}>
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
                  value={childName}
                  onChangeText={setChildName}
                />
              </>
            )}

            <Text style={styles.label}>Class *</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter class"
              value={className}
              onChangeText={setClassName}
            />

            <Text style={styles.label}>Select School *</Text>

            {allSchools.map((item) => (
              <Pressable
                key={item}
                style={[
                  styles.childOption,
                  school === item && styles.selectedOption,
                ]}
                onPress={() => setSchool(item)}
              >
                <Text style={styles.name}>{item}</Text>

                <FontAwesome
                  name={school === item ? "check-circle" : "circle-o"}
                  size={21}
                  color="#74836A"
                />
              </Pressable>
            ))}
          </View>
        )}

        {childDetailsSelected && (
          <>
            <Text style={styles.heading}>Available Drivers</Text>

            {filteredDrivers.length === 0 ? (
              <Text style={styles.emptyText}>
                No drivers are currently available for this school.
              </Text>
            ) : (
              filteredDrivers.map((driver) => (
                <Pressable
                  key={driver.id}
                  style={styles.card}
                  onPress={() => openDriver(driver)}
                >
                  <View style={styles.topRow}>
                    <View style={styles.iconBox}>
                      <FontAwesome name="user" size={23} color="#74836A" />
                    </View>

                    <View style={styles.driverInfo}>
                      <Text style={styles.name}>{driver.name}</Text>

                      <Text style={styles.detail}>Van: {driver.van}</Text>
                    </View>

                    <FontAwesome
                      name="chevron-right"
                      size={15}
                      color="#79695B"
                    />
                  </View>

                  <Text style={styles.detail}>Phone: {driver.phone}</Text>

                  <Text style={styles.detail}>
                    {driver.availableSeats} available seats
                  </Text>

                  {driver.schools
                    .filter((item) => item.name === school)
                    .map((item) => (
                      <View key={item.name}>
                        <Text style={styles.detail}>
                          Pickup: {item.pickupTime}
                        </Text>

                        <Text style={styles.detail}>
                          Drop-off: {item.dropTime}
                        </Text>
                      </View>
                    ))}

                  <Text style={styles.viewProfile}>View Driver Details</Text>
                </Pressable>
              ))
            )}
          </>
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
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#493B32",
  },
  subtitle: {
    color: "#79695B",
    marginBottom: 18,
  },
  heading: {
    color: "#493B32",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 18,
    marginBottom: 12,
  },
  childOption: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8D9C5",
    borderRadius: 10,
    padding: 13,
    marginBottom: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectedOption: {
    borderColor: "#74836A",
    borderWidth: 2,
  },
  name: {
    color: "#493B32",
    fontWeight: "bold",
    fontSize: 15,
  },
  detail: {
    color: "#79695B",
    fontSize: 13,
    marginTop: 6,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: "#EEF1E9",
    borderRadius: 10,
    padding: 14,
    marginTop: 5,
  },
  addButtonText: {
    color: "#493B32",
    fontWeight: "bold",
  },
  form: {
    backgroundColor: "#EEF1E9",
    borderRadius: 12,
    padding: 13,
    marginTop: 15,
  },
  label: {
    color: "#493B32",
    fontWeight: "bold",
    fontSize: 13,
    marginTop: 12,
    marginBottom: 7,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8D9C5",
    borderRadius: 9,
    padding: 13,
    color: "#493B32",
    fontSize: 14,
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
    marginBottom: 10,
  },
  iconBox: {
    width: 45,
    height: 45,
    borderRadius: 25,
    backgroundColor: "#EEF1E9",
    justifyContent: "center",
    alignItems: "center",
  },
  driverInfo: {
    flex: 1,
    marginLeft: 12,
  },
  viewProfile: {
    color: "#74836A",
    fontWeight: "bold",
    marginTop: 14,
    textAlign: "right",
  },
  emptyText: {
    color: "#79695B",
    marginTop: 8,
  },
});
