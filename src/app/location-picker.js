import { FontAwesome } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import VanMap, { Marker, UrlTile } from "../components/VanMap";
import Header from "../components/Header";
import { supabase } from "../lib/supabase";
import { Colors, Radius, Shadows } from "../constants/design";

const SEARCH_URL = "https://nominatim.openstreetmap.org/search";

// Map-based location picker. Tap the map to drop/move the pin, or
// search an address via OpenStreetMap Nominatim (free, no API key).
// mode=child  -> saves children.pickup_latitude/longitude
// mode=school -> saves schools.latitude/longitude
//
// Initial position rules:
//   1. A previously saved pin always wins (never overwritten by GPS).
//   2. Otherwise the device's current GPS position is used.
//   3. If GPS is unavailable, the map stays unmounted until the user
//      searches for a place (search works without GPS).
export default function LocationPicker() {
  const router = useRouter();
  const { mode, childId, schoolId } = useLocalSearchParams();
  const mapRef = useRef(null);

  const [selected, setSelected] = useState(null);
  const [region, setRegion] = useState(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(true);
  // Nearby search found nothing -> offer an explicit wider search.
  const [wideOffered, setWideOffered] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  // Reference point for nearby search: the saved/selected pin wins,
  // then the map centre (GPS or last-known position).
  const searchRef = useRef(null);

  function applyCoord(coord) {
    setSelected(coord);
    setRegion({
      ...coord,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  }

  // Load any previously saved coordinates so the pin reopens in place.
  // Only when NOTHING is saved do we fall back to the device GPS.
  useEffect(() => {
    let active = true;

    async function init() {
      let saved = null;

      if (mode === "child" && childId) {
        const { data } = await supabase
          .from("children")
          .select("pickup_latitude, pickup_longitude")
          .eq("id", childId)
          .maybeSingle();

        if (data?.pickup_latitude != null) {
          saved = {
            latitude: data.pickup_latitude,
            longitude: data.pickup_longitude,
          };
        }
      } else if (mode === "school" && schoolId) {
        const { data } = await supabase
          .from("schools")
          .select("latitude, longitude")
          .eq("id", schoolId)
          .maybeSingle();

        if (data?.latitude != null) {
          saved = {
            latitude: data.latitude,
            longitude: data.longitude,
          };
        }
      }

      if (!active) return;

      if (saved) {
        // Editing an existing pin — GPS is never consulted.
        applyCoord(saved);
        setLocating(false);
        return;
      }

      // New location — centre on the device's real position.
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          if (active) {
            applyCoord({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
            setLocating(false);
            return;
          }
        }
      } catch {
        // Fall through to last-known / search-only mode.
      }

      if (!active) return;

      try {
        const lastKnown = await Location.getLastKnownPositionAsync();
        if (active && lastKnown) {
          applyCoord({
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
          });
        }
      } catch {
        // No location at all — user can still search for a place.
      }

      if (active) setLocating(false);
    }

    init();
    return () => {
      active = false;
    };
  }, [mode, childId, schoolId]);

  // Keep the search reference in sync without retriggering searches —
  // panning/dragging the pin updates where "nearby" is measured from.
  useEffect(() => {
    searchRef.current = selected || region || null;
  }, [selected, region]);

  // Runs one Nominatim query. `wide=false` bounds results to a
  // ~0.8° viewbox (~80 km) around the reference point; `wide=true`
  // searches globally. Results are deduplicated and labelled with a
  // short place name plus the remaining address for context.
  async function runSearch(text, wide) {
    const ref = searchRef.current;
    let url =
      `${SEARCH_URL}?format=jsonv2&limit=8&q=${encodeURIComponent(text)}`;

    if (!wide && ref) {
      const dLat = 0.4;
      const dLon = 0.4 / Math.max(Math.cos((ref.latitude * Math.PI) / 180), 0.2);
      // viewbox order: left,top,right,bottom (minLon,maxLat,maxLon,minLat)
      url += `&viewbox=${ref.longitude - dLon},${ref.latitude + dLat},` +
        `${ref.longitude + dLon},${ref.latitude - dLat}&bounded=1`;
    }

    const response = await fetch(url, {
      headers: { "User-Agent": "VanLily/1.0 (school van app)" },
    });
    const data = await response.json();

    const seen = new Set();
    return (Array.isArray(data) ? data : [])
      .filter((item) => {
        if (!item.place_id || seen.has(item.place_id)) return false;
        seen.add(item.place_id);
        return true;
      })
      .map((item) => {
        const parts = (item.display_name || "").split(",");
        return {
          id: item.place_id,
          label: parts[0]?.trim() || item.display_name,
          address: parts.slice(1).join(",").trim(),
          latitude: parseFloat(item.lat),
          longitude: parseFloat(item.lon),
        };
      });
  }

  // Debounced Nominatim search (usage policy: max ~1 req/s).
  // Nearby mode bounds the query to a viewbox around the reference
  // point so distant/unrelated places never appear first.
  useEffect(() => {
    const trimmed = query.trim();
    let active = true;

    const timer = setTimeout(async () => {
      if (trimmed.length < 3) {
        setResults([]);
        setWideOffered(false);
        setSearchFailed(false);
        return;
      }

      setSearching(true);
      setSearchFailed(false);
      try {
        const data = await runSearch(trimmed, false);

        if (!active) return;

        if (data.length === 0 && searchRef.current) {
          // Nothing nearby — let the user choose to search wider.
          setResults([]);
          setWideOffered(true);
        } else {
          setResults(data);
          setWideOffered(false);
        }
      } catch {
        if (active) {
          setResults([]);
          setWideOffered(false);
          setSearchFailed(true);
        }
      } finally {
        if (active) setSearching(false);
      }
    }, 700);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  // Wider (unbounded) search — only runs when the user asks for it.
  async function searchWider() {
    const trimmed = query.trim();
    if (trimmed.length < 3 || searching) return;

    setSearching(true);
    setSearchFailed(false);
    try {
      const data = await runSearch(trimmed, true);
      setResults(data);
      setWideOffered(false);
    } catch {
      setResults([]);
      setSearchFailed(true);
    } finally {
      setSearching(false);
    }
  }

  function pickResult(result) {
    const coord = {
      latitude: result.latitude,
      longitude: result.longitude,
    };
    setSelected(coord);
    setResults([]);
    setQuery(result.label);
    Keyboard.dismiss();

    if (mapRef.current) {
      mapRef.current.animateToRegion(
        { ...coord, latitudeDelta: 0.01, longitudeDelta: 0.01 },
        600,
      );
    } else {
      // Map not mounted yet (no GPS/saved position) — mount it here.
      applyCoord(coord);
    }
  }

  function onMapPress(event) {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setSelected({ latitude, longitude });
  }

  async function confirmLocation() {
    if (!selected) {
      Alert.alert("No Location", "Tap the map or search to pick a spot first.");
      return;
    }

    setSaving(true);
    try {
      if (mode === "child" && childId) {
        const { error } = await supabase
          .from("children")
          .update({
            pickup_latitude: selected.latitude,
            pickup_longitude: selected.longitude,
          })
          .eq("id", childId);

        if (error) throw error;
      } else if (mode === "school" && schoolId) {
        const { error } = await supabase
          .from("schools")
          .update({
            latitude: selected.latitude,
            longitude: selected.longitude,
          })
          .eq("id", schoolId);

        if (error) throw error;
      } else {
        throw new Error("Missing target");
      }

      router.back();
    } catch {
      Alert.alert("Error", "Could not save the location. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerWrap}>
        <Header
          title={mode === "school" ? "School Location" : "Pickup Location"}
          onBack={() => router.back()}
        />
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <FontAwesome name="search" size={15} color={Colors.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search address or place…"
            placeholderTextColor={Colors.faint}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
          />
          {searching ? (
            <ActivityIndicator size="small" color={Colors.primaryDark} />
          ) : query.length > 0 ? (
            <Pressable onPress={() => setQuery("")} hitSlop={8}>
              <FontAwesome name="times-circle" size={16} color={Colors.faint} />
            </Pressable>
          ) : null}
        </View>

        {results.length > 0 ? (
          <View style={styles.resultsCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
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
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {!searching && query.trim().length >= 3 ? (
          <View style={styles.statusCard}>
            {searchFailed ? (
              <Text style={styles.statusText}>
                Search failed — check your connection and try again.
              </Text>
            ) : wideOffered ? (
              <>
                <Text style={styles.statusText}>
                  No places found nearby.
                </Text>
                <Pressable
                  style={({ pressed }) => [
                    styles.widerButton,
                    pressed && styles.pressed,
                  ]}
                  onPress={searchWider}
                >
                  <FontAwesome
                    name="globe"
                    size={13}
                    color={Colors.primaryDark}
                  />
                  <Text style={styles.widerButtonText}>
                    Search a wider area
                  </Text>
                </Pressable>
              </>
            ) : results.length === 0 && !wideOffered ? (
              <Text style={styles.statusText}>
                No matching places found.
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={styles.mapWrap}>
        {locating ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Colors.primaryDark} />
            <Text style={styles.loadingText}>Getting your location…</Text>
          </View>
        ) : region ? (
          <VanMap
            ref={mapRef}
            style={styles.map}
            mapType="none"
            initialRegion={region}
            onPress={onMapPress}
          >
          <UrlTile
            urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maximumZ={19}
            flipY={false}
          />
          {selected ? (
            <Marker
              coordinate={selected}
              draggable
              onDragEnd={(event) =>
                setSelected({
                  latitude: event.nativeEvent.coordinate.latitude,
                  longitude: event.nativeEvent.coordinate.longitude,
                })
              }
            />
          ) : null}
          </VanMap>
        ) : (
          <View style={styles.noLocationBox}>
            <FontAwesome name="map-marker" size={26} color={Colors.muted} />
            <Text style={styles.noLocationTitle}>No position yet</Text>
            <Text style={styles.noLocationText}>
              Location access was not granted. Search for an address above —
              the map will open at the result.
            </Text>
          </View>
        )}

        {region && !selected ? (
          <View style={styles.hintPill}>
            <FontAwesome name="hand-pointer-o" size={13} color={Colors.ink} />
            <Text style={styles.hintText}>Tap the map to place the pin</Text>
          </View>
        ) : null}

        {region && selected ? (
          <View style={styles.coordPill}>
            <Text style={styles.coordText}>
              {selected.latitude.toFixed(5)},{" "}
              {selected.longitude.toFixed(5)}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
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
  searchWrap: {
    paddingHorizontal: 20,
    paddingTop: 10,
    zIndex: 10,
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
  resultsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 8,
    maxHeight: 190,
    ...Shadows.card,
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
  statusCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 8,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 9,
    ...Shadows.card,
  },
  statusText: {
    color: Colors.muted,
    fontSize: 12.5,
  },
  widerButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 7,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  widerButtonText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: "700",
  },
  mapWrap: {
    flex: 1,
    marginTop: 10,
  },
  map: {
    flex: 1,
  },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: Colors.surfaceAlt,
  },
  loadingText: {
    color: Colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  noLocationBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 32,
  },
  noLocationTitle: {
    color: Colors.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  noLocationText: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  hintPill: {
    position: "absolute",
    top: 14,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...Shadows.card,
  },
  hintText: {
    color: Colors.ink,
    fontSize: 12,
    fontWeight: "600",
  },
  coordPill: {
    position: "absolute",
    bottom: 16,
    alignSelf: "center",
    backgroundColor: Colors.ink,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  coordText: {
    color: Colors.surface,
    fontSize: 11.5,
    fontWeight: "700",
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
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
