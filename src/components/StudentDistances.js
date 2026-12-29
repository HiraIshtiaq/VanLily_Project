import { StyleSheet, Text, View } from "react-native";
import { Colors } from "../constants/design";
import { useToday } from "../hooks/useToday";
import { activeJourney, journeyDestination } from "../lib/arrivalAlerts";
import { ESTIMATE_NOTE, measure } from "../lib/geo";
import DistanceRow from "./DistanceRow";

const NO_POSITION = {
  loading: "Finding your location…",
  denied: "Location is off",
  off: "Location is off",
  unavailable: "No GPS signal",
};

export default function StudentDistances({
  student,
  schools,
  journeys,
  position,
  status,
  showNote = false,
}) {
  const school = schools?.find((item) =>
    student.schoolId
      ? item.schoolId === student.schoolId
      : item.name === student.school,
  );
  const pickup = {
    latitude: student.pickupLatitude,
    longitude: student.pickupLongitude,
  };
  const today = useToday();
  const next = journeyDestination(activeJourney(journeys, student.id, today));

  const missingText = (saved, text) =>
    saved ? NO_POSITION[status] || "Not available" : text;

  return (
    <View>
      <DistanceRow
        icon="home"
        label={next === "home" ? "Next stop: home" : "To home / pickup"}
        highlight={next === "home"}
        value={measure(position, pickup)}
        missing={missingText(
          student.pickupLatitude != null,
          "Parent has not set it",
        )}
      />
      <DistanceRow
        icon="graduation-cap"
        label={next === "school" ? "Next stop: school" : "To school"}
        highlight={next === "school"}
        value={measure(position, school)}
        missing={missingText(school?.latitude != null, "Set it in My Schools")}
      />
      {showNote ? <Text style={styles.note}>{ESTIMATE_NOTE}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    color: Colors.faint,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 6,
  },
});
