import { FontAwesome } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Header from "../components/Header";
import VanMap from "../components/VanMap";
import { Colors, Radius, Shadows } from "../constants/design";
import { useKeyboardVisible } from "../hooks/useKeyboardVisible";
import { getPositionWithTimeout } from "../lib/currentPosition";
import { formatDistance, haversineKm, isValidCoord } from "../lib/geo";
import { goBack } from "../lib/goBack";
import { searchPlaces } from "../lib/placeSearch";
import { supabase } from "../lib/supabase";
import { withTimeout } from "../lib/timeout";

const TARGETS = {
  child: {
    table: "children",
    latitude: "pickup_latitude",
    longitude: "pickup_longitude",
  },
  school: { table: "schools", latitude: "latitude", longitude: "longitude" },
};

export default function LocationPicker() {
  const { mode, childId, schoolId } = useLocalSearchParams();
  const target = TARGETS[mode];
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const targetId = mode === "school" ? schoolId : childId;

  const [saved, setSaved] = useState(null);

  const [loadState, setLoadState] = useState("loading");

  const [selected, setSelected] = useState(null);
  const [nearby, setNearby] = useState(null);
  const [locating, setLocating] = useState(false);
  const [gpsMessage, setGpsMessage] = useState("");

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [searchOutcome, setSearchOutcome] = useState("");
  const [searchedWide, setSearchedWide] = useState(false);

  const [showMap, setShowMap] = useState(false);

  const [mapFrame, setMapFrame] = useState(0);
  const [saving, setSaving] = useState(false);

  const choiceRef = useRef(0);
  const searchIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const choose = useCallback((point, { recenter = true } = {}) => {
    choiceRef.current += 1;
    setSelected(point);
    setGpsMessage("");
    if (recenter) setMapFrame((value) => value + 1);
  }, []);

  const locate = useCallback(
    async ({ ask }) => {
      const choice = choiceRef.current;
      const isCurrent = () =>
        mountedRef.current && choice === choiceRef.current;

      setLocating(true);
      setGpsMessage("");
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== "granted") {
          if (isCurrent()) {
            setGpsMessage(
              "Location permission is off. You can still search for an address.",
            );
          }
          if (ask && !permission.canAskAgain) {
            Alert.alert(
              "Permission Needed",
              "Allow location access for VanLily in system settings, or search for an address instead.",
              [
                { text: "Not Now", style: "cancel" },
                {
                  text: "Open Settings",
                  onPress: () => Linking.openSettings(),
                },
              ],
            );
          }
          return;
        }

        const { coords } = await getPositionWithTimeout();
        if (isCurrent()) {
          choose({
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: coords.accuracy,
            label: "Your current location",
          });
        }
      } catch {
        if (isCurrent()) {
          setGpsMessage(
            "Could not get a GPS signal. Turn on location, move near a window and try again, or search for an address.",
          );
        }

        const last = await Location.getLastKnownPositionAsync().catch(
          () => null,
        );
        if (mountedRef.current && last) {
          setNearby({
            latitude: last.coords.latitude,
            longitude: last.coords.longitude,
          });
        }
      } finally {
        if (mountedRef.current) setLocating(false);
      }
    },
    [choose],
  );

  const loadSaved = useCallback(async () => {
    setLoadState("loading");

    let row = null;
    let failed = !target || !targetId;
    if (!failed) {
      const { data, error } = await withTimeout((signal) =>
        supabase
          .from(target.table)
          .select(`${target.latitude}, ${target.longitude}`)
          .eq("id", targetId)
          .abortSignal(signal)
          .maybeSingle(),
      );
      row = data;
      failed = Boolean(error) || !data;
    }
    if (!mountedRef.current) return;
    if (failed) {
      setLoadState("failed");
      return;
    }

    const pin = {
      latitude: row[target.latitude],
      longitude: row[target.longitude],
    };
    setLoadState("ready");
    if (isValidCoord(pin)) {
      setSaved(pin);
      choose({ ...pin, label: "Saved location" });
    } else {
      locate({ ask: false });
    }
  }, [target, targetId, choose, locate]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSaved();
  }, [loadSaved]);

  const center = selected || nearby;

  async function search(wide = false) {
    const text = query.trim();
    if (text.length < 3 || searching) return;

    Keyboard.dismiss();
    const id = (searchIdRef.current += 1);
    setSearching(true);
    setSearchOutcome("");
    setSearchedWide(wide);
    let places = [];
    let outcome = "failed";
    try {
      places = await searchPlaces(text, center, { wide });
      outcome = places.length === 0 ? "none" : "";
    } catch {}
    if (!mountedRef.current) return;
    setSearching(false);
    if (id !== searchIdRef.current) return;
    setResults(places);
    setSearchOutcome(outcome);
  }

  function changeQuery(text) {
    searchIdRef.current += 1;
    setQuery(text);
    setResults([]);
    setSearchOutcome("");
  }

  function pickResult(result) {
    changeQuery(result.label);
    Keyboard.dismiss();
    choose({
      latitude: result.latitude,
      longitude: result.longitude,
      label: result.label,
    });
  }

  function confirmLocation() {
    if (!selected || saving) return;

    const movedKm = saved ? haversineKm(saved, selected) : null;
    if (movedKm == null) {
      save();
    } else if (movedKm < 0.001) {
      goBack();
    } else {
      Alert.alert(
        "Replace Saved Location?",
        `The new location is ${formatDistance(movedKm)} away from the saved one.`,
        [
          { text: "Keep Saved", style: "cancel" },
          { text: "Replace", onPress: save },
        ],
      );
    }
  }

  async function save() {
    setSaving(true);
    const { data, error } = await withTimeout((signal) =>
      supabase
        .from(target.table)
        .update({
          [target.latitude]: selected.latitude,
          [target.longitude]: selected.longitude,
        })
        .eq("id", targetId)
        .select(`${target.latitude}, ${target.longitude}`)
        .abortSignal(signal),
    );
    if (mountedRef.current) setSaving(false);

    const row = data?.[0];
    if (error || !row) {
      Alert.alert(
        "Location Not Saved",
        error
          ? "Check your internet connection and try again."
          : "You don't have permission to change this location.",
      );
      return;
    }
    if (
      row[target.latitude] !== selected.latitude ||
      row[target.longitude] !== selected.longitude
    ) {
      Alert.alert("Location Not Saved", "Please try again.");
      return;
    }

    if (mountedRef.current) goBack();
    Alert.alert(
      "Location Saved",
      mode === "school"
        ? "The school location has been saved."
        : "The pickup location has been saved.",
    );
  }

  const selectedIsSaved =
    saved && selected && haversineKm(saved, selected) < 0.001;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.container}>
      <View style={styles.headerWrap}>
        <Header
          title={mode === "school" ? "School Location" : "Pickup Location"}
          onBack={goBack}
        />
      </View>

      {loadState === "loading" ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color={Colors.primaryDark} />
          <Text style={styles.loadingText}>Checking saved location…</Text>
        </View>
      ) : loadState === "failed" ? (
        <View style={styles.centerBox}>
          <FontAwesome name="wifi" size={24} color={Colors.muted} />
          <Text style={styles.boxTitle}>Could not load this location</Text>
          <Text style={styles.boxText}>
            Check your internet connection. Your saved location has not been
            changed.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.pillButton,
              styles.centered,
              pressed && styles.pressed,
            ]}
            onPress={loadSaved}
          >
            <Text style={styles.pillButtonText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.searchWrap}>
            <View style={styles.searchBox}>
              <FontAwesome name="search" size={15} color={Colors.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search address or place…"
                placeholderTextColor={Colors.faint}
                value={query}
                onChangeText={changeQuery}
                onSubmitEditing={() => search()}
                returnKeyType="search"
                autoCorrect={false}
              />
              {searching ? (
                <ActivityIndicator size="small" color={Colors.primaryDark} />
              ) : query.length > 0 ? (
                <>
                  <Pressable onPress={() => changeQuery("")} hitSlop={8}>
                    <FontAwesome
                      name="times-circle"
                      size={16}
                      color={Colors.faint}
                    />
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [
                      styles.pillButton,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => search()}
                  >
                    <Text style={styles.pillButtonText}>Search</Text>
                  </Pressable>
                </>
              ) : null}
            </View>

            <View style={styles.buttonRow}>
              <Pressable
                style={({ pressed }) => [
                  styles.pillButton,
                  (pressed || locating) && styles.pressed,
                ]}
                onPress={() => locate({ ask: true })}
                disabled={locating}
              >
                {locating ? (
                  <ActivityIndicator size="small" color={Colors.primaryDark} />
                ) : (
                  <FontAwesome
                    name="crosshairs"
                    size={13}
                    color={Colors.primaryDark}
                  />
                )}
                <Text style={styles.pillButtonText}>
                  {locating ? "Getting GPS…" : "Use my current location"}
                </Text>
              </Pressable>

              {center ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.pillButton,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => setShowMap((value) => !value)}
                >
                  <FontAwesome
                    name="map-o"
                    size={12}
                    color={Colors.primaryDark}
                  />
                  <Text style={styles.pillButtonText}>
                    {showMap ? "Hide map" : "Show map"}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {gpsMessage ? (
              <View style={styles.statusCard}>
                <Text style={styles.statusText}>{gpsMessage}</Text>
              </View>
            ) : null}

            {!searching && searchOutcome ? (
              <View style={styles.statusCard}>
                <Text style={styles.statusText}>
                  {searchOutcome === "failed"
                    ? "Search failed — check your connection and try again."
                    : searchedWide || !center
                      ? "No matching places found. Try a shorter name or a nearby landmark."
                      : "No places found nearby."}
                </Text>
                {searchOutcome === "none" && center && !searchedWide ? (
                  <Pressable
                    style={({ pressed }) => [
                      styles.pillButton,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => search(true)}
                  >
                    <FontAwesome
                      name="globe"
                      size={13}
                      color={Colors.primaryDark}
                    />
                    <Text style={styles.pillButtonText}>
                      Search a wider area
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>

          {results.length > 0 ? (
            <ScrollView
              style={styles.results}
              contentContainerStyle={styles.resultsContent}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.resultsNote}>
                {center
                  ? `Nearest first, straight-line distance from ${
                      selected ? "the selected location" : "your last position"
                    }.`
                  : "Turn on GPS to see how far each place is."}{" "}
                © OpenStreetMap contributors
              </Text>
              <View style={styles.resultsCard}>
                {results.map((result) => (
                  <Pressable
                    key={result.id}
                    style={({ pressed }) => [
                      styles.resultRow,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => pickResult(result)}
                  >
                    <FontAwesome
                      name="map-marker"
                      size={14}
                      color={Colors.primaryDark}
                    />
                    <View style={styles.resultTextWrap}>
                      <Text style={styles.resultTitle} numberOfLines={1}>
                        {result.label}
                      </Text>
                      {result.address ? (
                        <Text style={styles.resultAddress} numberOfLines={2}>
                          {result.address}
                        </Text>
                      ) : null}
                    </View>
                    {result.distanceKm != null ? (
                      <Text style={styles.resultDistance}>
                        {formatDistance(result.distanceKm)}
                      </Text>
                    ) : null}
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          ) : (
            <View style={styles.body}>
              {selected ? (
                <View style={styles.selectedCard}>
                  <View style={styles.selectedIcon}>
                    <FontAwesome
                      name="map-marker"
                      size={18}
                      color={Colors.primaryDark}
                    />
                  </View>
                  <View style={styles.resultTextWrap}>
                    <Text style={styles.selectedTitle}>
                      {selected.label || "Selected on map"}
                    </Text>
                    <Text style={styles.resultAddress}>
                      {selected.latitude.toFixed(5)},{" "}
                      {selected.longitude.toFixed(5)}
                      {selected.accuracy
                        ? ` · accurate to about ${Math.round(selected.accuracy)} m`
                        : ""}
                    </Text>
                    <Text style={styles.resultAddress}>
                      {selectedIsSaved ? "Saved" : "Not saved yet"}
                    </Text>
                  </View>
                </View>
              ) : null}

              {showMap && center ? (
                <View style={styles.mapWrap}>
                  <VanMap
                    style={styles.map}
                    markers={[
                      {
                        latitude: center.latitude,
                        longitude: center.longitude,
                        color: selected ? Colors.primaryDark : Colors.faint,
                      },
                    ]}
                    frameKey={String(mapFrame)}
                    onPress={(point) => choose(point, { recenter: false })}
                  />
                  <View style={styles.hintPill} pointerEvents="none">
                    <Text style={styles.hintText}>
                      Tap the map to move the pin
                    </Text>
                  </View>
                </View>
              ) : !selected ? (
                <View style={styles.centerBox}>
                  <FontAwesome
                    name="map-marker"
                    size={26}
                    color={Colors.muted}
                  />
                  <Text style={styles.boxTitle}>
                    {locating ? "Getting your location…" : "No location yet"}
                  </Text>
                  <Text style={styles.boxText}>
                    {locating
                      ? "This takes up to 20 seconds. You can also search for an address now."
                      : "Use your current location or search for an address above."}
                  </Text>
                </View>
              ) : null}
            </View>
          )}

          <View
            style={[
              styles.footer,
              { paddingBottom: insets.bottom + 14 },
              keyboardVisible && styles.hidden,
            ]}
          >
            <Pressable
              style={({ pressed }) => [
                styles.confirmButton,
                (!selected || saving) && styles.confirmDisabled,
                pressed && styles.pressed,
              ]}
              onPress={confirmLocation}
              disabled={!selected || saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.surface} />
              ) : (
                <>
                  <FontAwesome name="check" size={15} color={Colors.surface} />
                  <Text style={styles.confirmText}>Confirm Location</Text>
                </>
              )}
            </Pressable>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hidden: {
    display: "none",
  },
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerWrap: {
    paddingHorizontal: 20,
  },
  searchWrap: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 13,
    paddingVertical: 11,
    ...Shadows.card,
  },
  searchInput: {
    flex: 1,
    color: Colors.ink,
    fontSize: 14,
  },
  buttonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  pillButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 7,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  centered: {
    alignSelf: "center",
  },
  pillButtonText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: "700",
  },
  statusCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 8,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 9,
  },
  statusText: {
    color: Colors.muted,
    fontSize: 12.5,
    lineHeight: 18,
  },
  results: {
    flex: 1,
    marginTop: 10,
  },
  resultsContent: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  resultsNote: {
    color: Colors.muted,
    fontSize: 11,
    lineHeight: 15,
    marginBottom: 7,
  },
  resultsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSoft,
  },
  resultTextWrap: {
    flex: 1,
  },
  resultTitle: {
    color: Colors.ink,
    fontSize: 13,
    fontWeight: "700",
  },
  resultAddress: {
    color: Colors.muted,
    fontSize: 11.5,
    lineHeight: 15,
    marginTop: 2,
  },
  resultDistance: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: "800",
  },
  body: {
    flex: 1,
    marginTop: 12,
  },
  selectedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginHorizontal: 20,
    padding: 13,
    ...Shadows.card,
  },
  selectedIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedTitle: {
    color: Colors.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  mapWrap: {
    flex: 1,
    marginTop: 12,
  },
  map: {
    flex: 1,
  },
  hintPill: {
    position: "absolute",
    top: 12,
    alignSelf: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  hintText: {
    color: Colors.ink,
    fontSize: 12,
    fontWeight: "600",
  },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 32,
  },
  loadingText: {
    color: Colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  boxTitle: {
    color: Colors.ink,
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  boxText: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 14,
    backgroundColor: Colors.background,
  },
  confirmButton: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.md,
    padding: 15,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
  },
  confirmDisabled: {
    opacity: 0.5,
  },
  confirmText: {
    color: Colors.surface,
    fontWeight: "700",
    fontSize: 14.5,
  },
  pressed: {
    opacity: 0.85,
  },
});
