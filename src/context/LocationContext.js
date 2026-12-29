import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import * as Location from "expo-location";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppState } from "react-native";
import { journeyDestination } from "../lib/arrivalAlerts";
import { getPositionWithTimeout } from "../lib/currentPosition";
import {
  CHECK_INTERVAL_MS,
  beginTrip,
  endTrip,
  handlePosition,
  onTripEnd,
  refreshTripStops,
  resumeTrip,
  tidyTrip,
} from "../lib/tripTracker";
import { useToday } from "../hooks/useToday";
import { AuthContext } from "./AuthContext";
import { DriverContext } from "./DriverContext";

export const LocationContext = createContext(null);

const KEEP_AWAKE_TAG = "vanlily-trip";

function trackWhileOpen() {
  let timer = null;

  const run = () =>
    getPositionWithTimeout()
      .then((position) => handlePosition(position.coords))
      .catch((error) => console.warn("Location check failed:", error?.message));

  const start = () => {
    clearInterval(timer);
    run();
    timer = setInterval(run, CHECK_INTERVAL_MS);
  };

  start();
  activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});

  const appState = AppState.addEventListener("change", (state) => {
    if (state === "active") start();
    else if (state === "background") clearInterval(timer);
  });

  return () => {
    clearInterval(timer);
    appState.remove();
    Promise.resolve(deactivateKeepAwake(KEEP_AWAKE_TAG)).catch(() => {});
  };
}

export function LocationProvider({ children }) {
  const { user, checking } = useContext(AuthContext);
  const { driver, journeys } = useContext(DriverContext) || {};
  const driverId = driver?.id || null;

  const [trip, setTrip] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const sharing = trip !== null;
  const foregroundOnly = trip?.background === false;

  useEffect(() => onTripEnd(() => setTrip(null)), []);

  useEffect(() => {
    if (!driverId) return;
    let active = true;
    resumeTrip(driverId).then((resumed) => {
      if (active && resumed) setTrip(resumed);
      return tidyTrip(driverId);
    });
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") tidyTrip(driverId);
    });
    return () => {
      active = false;
      appState.remove();
    };
  }, [driverId]);

  useEffect(() => {
    if (foregroundOnly) return trackWhileOpen();
  }, [foregroundOnly]);

  useEffect(() => {
    refreshTripStops();
  }, [journeys]);

  useEffect(() => {
    if (checking) return;
    if (!user || (user.role && user.role !== "Driver")) endTrip();
  }, [user, checking]);

  const startTrip = useCallback(async () => {
    const fail = (message) => {
      setStatusMessage(message);
      return message;
    };

    if (!driverId) return fail("Driver profile is not ready yet.");

    setStatusMessage("Requesting location permission…");

    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        return fail(
          "Location permission denied. Enable it in system settings to share your trip.",
        );
      }

      if (permission.android?.accuracy === "coarse") {
        return fail(
          "Arrival alerts need your precise location. Turn on “Use precise location” for VanLily in system settings.",
        );
      }

      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        return fail("Location services are turned off on this device.");
      }

      setTrip(await beginTrip(driverId));
      setStatusMessage("");
      getPositionWithTimeout()
        .then((position) => handlePosition(position.coords))
        .catch(() => {});
      return null;
    } catch {
      return fail("Could not start location sharing. Try again.");
    }
  }, [driverId]);

  const stopTrip = useCallback(async () => {
    setStatusMessage("");
    await endTrip();
  }, []);

  const today = useToday();
  const hasActiveJourney = (journeys || []).some(
    (journey) =>
      journey.journey_date === today && journeyDestination(journey) !== null,
  );

  let tripMessage = "";
  if (sharing && !hasActiveJourney) {
    tripMessage =
      "Location is shared. Start a student's journey to send arrival alerts.";
  } else if (sharing) {
    tripMessage = foregroundOnly
      ? "Parents are alerted when you are about 5 minutes away. Keep the app open."
      : "Parents are alerted when you are about 5 minutes away. You can lock your phone.";
  }
  const message = statusMessage || tripMessage;

  const value = useMemo(
    () => ({
      sharing,
      statusMessage: message,
      hasActiveJourney,
      startTrip,
      endTrip: stopTrip,
    }),
    [sharing, message, hasActiveJourney, startTrip, stopTrip],
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}
