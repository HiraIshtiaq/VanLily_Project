import * as Location from "expo-location";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import { supabase } from "../lib/supabase";
import { AuthContext } from "./AuthContext";
import { DriverContext } from "./DriverContext";

export const LocationContext = createContext(null);

const WATCH_OPTIONS = {
  accuracy: Location.Accuracy.Balanced,
  timeInterval: 300000, // report at most every 5 minutes
  distanceInterval: 100, // or every 100 meters
};

/**
 * Foreground-only trip location sharing for drivers.
 * One row per driver in driver_locations = latest position only.
 * The row is deleted when the trip ends, so parents never see
 * stale "active" locations.
 */
export function LocationProvider({ children }) {
  const { user } = useContext(AuthContext);
  const { driver } = useContext(DriverContext) || {};

  const [sharing, setSharing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const subscriptionRef = useRef(null);

  const stopWatching = useCallback(() => {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }
  }, []);

  const pushLocation = useCallback(
    async (coords) => {
      if (!driver?.id) return;

      const { error } = await supabase.from("driver_locations").upsert(
        {
          driver_id: driver.id,
          latitude: coords.latitude,
          longitude: coords.longitude,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "driver_id" },
      );

      if (error) {
        console.warn("Could not save location:", error.message);
      }
    },
    [driver],
  );

  const endTrip = useCallback(async () => {
    stopWatching();
    setSharing(false);
    setStatusMessage("");

    if (driver?.id) {
      const { error } = await supabase
        .from("driver_locations")
        .delete()
        .eq("driver_id", driver.id);

      if (error) {
        console.warn("Could not clear location:", error.message);
      }
    }
  }, [driver, stopWatching]);

  const startTrip = useCallback(async () => {
    if (!driver?.id) {
      setStatusMessage("Driver profile is not ready yet.");
      return false;
    }

    setStatusMessage("Requesting location permission…");

    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== "granted") {
      setStatusMessage(
        "Location permission denied. Enable it in system settings to share your trip.",
      );
      return false;
    }

    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      setStatusMessage("Location services are turned off on this device.");
      return false;
    }

    try {
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      await pushLocation(position.coords);
    } catch {
      setStatusMessage("Could not get your current location. Try again.");
      return false;
    }

    stopWatching();
    subscriptionRef.current = await Location.watchPositionAsync(
      WATCH_OPTIONS,
      (pos) => pushLocation(pos.coords),
      (error) => {
        console.warn("Location watch error:", error?.message);
      },
    );

    setSharing(true);
    setStatusMessage("Sharing your live location with parents.");
    return true;
  }, [driver, pushLocation, stopWatching]);

  // Stop sharing if the driver logs out — GPS updates stop AND the
  // stored location row is removed so parents never see a stale pin.
  useEffect(() => {
    if (user && user.role === "Driver") return;

    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      stopWatching();
      setSharing(false);

      if (driver?.id) {
        const { error } = await supabase
          .from("driver_locations")
          .delete()
          .eq("driver_id", driver.id);

        if (error) {
          console.warn("Could not clear location on logout:", error.message);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [user, driver, stopWatching]);

  // Pause GPS when the app goes to background; resume row stays as the
  // last known position (foreground-only sharing).
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active" && subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      } else if (state === "active" && sharing && driver?.id) {
        // Re-subscribe when the driver returns to the app mid-trip.
        Location.watchPositionAsync(WATCH_OPTIONS, (pos) =>
          pushLocation(pos.coords),
        ).then((sub) => {
          subscriptionRef.current = sub;
        });
      }
    });
    return () => sub.remove();
  }, [sharing, driver, pushLocation]);

  // Never leave an orphaned watch subscription behind.
  useEffect(() => stopWatching, [stopWatching]);

  const value = useMemo(
    () => ({ sharing, statusMessage, startTrip, endTrip }),
    [sharing, statusMessage, startTrip, endTrip],
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}
