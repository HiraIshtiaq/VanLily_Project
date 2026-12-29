import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";
import { dueAlerts } from "./arrivalAlerts";
import { journeyDateString } from "./journey";
import { supabase } from "./supabase";

const TRIP_TASK = "vanlily-trip-location";
const TRIP_KEY = "vanlily.trip";
const ALERT_LOG_KEY = "vanlily.arrivalAlerts";
const CLEAR_KEY = "vanlily.clearLocation";

export const CHECK_INTERVAL_MS = 30 * 1000;
const UPLOAD_INTERVAL_MS = 5 * 60 * 1000;
const UPLOAD_SLACK_MS = 10 * 1000;
const MAX_TRIP_MS = 4 * 60 * 60 * 1000;
const MAX_ALERT_ACCURACY_M = 500;
const STUCK_AFTER_MS = 60 * 1000;

const STOPS_SELECT =
  "id, child_id, direction, stage, children(name, parent_id, pickup_latitude, pickup_longitude, schools!children_school_id_fkey(latitude, longitude))";

let stops = null;
let stopsVersion = 0;
let running = null;
let generation = 0;
let clearing = null;
const endListeners = new Set();

async function readJson(key) {
  try {
    return JSON.parse(await AsyncStorage.getItem(key));
  } catch {
    return null;
  }
}

const writeJson = (key, value) =>
  AsyncStorage.setItem(key, JSON.stringify(value)).catch((error) =>
    console.warn("Could not store trip data:", error?.message),
  );

function mapStop(row) {
  const child = row.children;
  return {
    journey: { id: row.id, direction: row.direction, stage: row.stage },
    childId: row.child_id,
    childName: child?.name || "",
    parentId: child?.parent_id || null,
    home: {
      latitude: child?.pickup_latitude,
      longitude: child?.pickup_longitude,
    },
    school: {
      latitude: child?.schools?.latitude,
      longitude: child?.schools?.longitude,
    },
  };
}

async function loadStops(driverId) {
  const version = stopsVersion;
  const { data, error } = await supabase
    .from("journeys")
    .select(STOPS_SELECT)
    .eq("driver_id", driverId)
    .eq("journey_date", journeyDateString());

  if (error) {
    console.warn("Could not load trip stops:", error.message);
    return;
  }
  if (version === stopsVersion) stops = (data || []).map(mapStop);
}

async function sendDueAlerts(position, isCurrent) {
  if (!stops?.length) return;

  const today = journeyDateString();
  const saved = await readJson(ALERT_LOG_KEY);
  const log = saved?.date === today ? saved.log : {};
  const now = Date.now();

  for (const { key, row } of dueAlerts({ position, stops, log, now })) {
    if (!isCurrent()) return;
    const { error } = await supabase.from("notifications").insert(row);
    if (error) {
      console.warn("Could not send arrival alert:", error.message);
      continue;
    }
    log[key] = { sentAt: now, count: (log[key]?.count || 0) + 1 };
    await writeJson(ALERT_LOG_KEY, { date: today, log });
  }
}

async function check(position) {
  const startedIn = generation;
  const isCurrent = () => startedIn === generation;

  const trip = await readJson(TRIP_KEY);
  if (!trip) {
    await stopLocationTask();
    return;
  }
  if (Date.now() - trip.startedAt > MAX_TRIP_MS) {
    endTrip();
    return;
  }

  const { data } = await supabase.auth.getSession();
  if (!data?.session) return;

  const uploadDue =
    Date.now() - trip.lastUploadAt >= UPLOAD_INTERVAL_MS - UPLOAD_SLACK_MS;

  if (uploadDue || !stops) await loadStops(trip.driverId);

  if (!(position.accuracy > MAX_ALERT_ACCURACY_M)) {
    await sendDueAlerts(position, isCurrent);
  }

  if (!uploadDue || !isCurrent()) return;

  const { error } = await supabase.from("driver_locations").upsert(
    {
      driver_id: trip.driverId,
      latitude: position.latitude,
      longitude: position.longitude,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "driver_id" },
  );

  if (error) {
    console.warn("Could not save location:", error.message);
    return;
  }
  if (isCurrent()) {
    await writeJson(TRIP_KEY, { ...trip, lastUploadAt: Date.now() });
    await AsyncStorage.removeItem(CLEAR_KEY).catch(() => {});
  }
}

export async function handlePosition(position) {
  if (running && Date.now() - running.startedAt < STUCK_AFTER_MS) return;

  const current = { startedAt: Date.now() };
  current.promise = check(position)
    .catch((error) => console.warn("Location check failed:", error?.message))
    .finally(() => {
      if (running === current) running = null;
    });
  running = current;
  await current.promise;
}

if (Platform.OS !== "web") {
  TaskManager.defineTask(TRIP_TASK, async ({ data, error }) => {
    if (error) {
      console.warn("Trip location error:", error.message);
      return;
    }
    const latest = data?.locations?.at(-1);
    if (latest) await handlePosition(latest.coords);
  });
}

async function stopLocationTask() {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TRIP_TASK)) {
      await Location.stopLocationUpdatesAsync(TRIP_TASK);
    }
  } catch {
  }
}

async function startLocationTask() {
  if (Platform.OS !== "android") return false;

  try {
    if (!(await TaskManager.isAvailableAsync())) return false;

    await Location.startLocationUpdatesAsync(TRIP_TASK, {
      accuracy: Location.Accuracy.High,
      timeInterval: CHECK_INTERVAL_MS,
      distanceInterval: 0,
      foregroundService: {
        notificationTitle: "VanLily trip in progress",
        notificationBody:
          "Sharing the van's location with parents. Open the app to end the trip.",
        notificationColor: "#74836A",
        killServiceOnDestroy: false,
      },
    });
    return true;
  } catch (error) {
    console.warn("Background location unavailable:", error?.message);
    return Location.hasStartedLocationUpdatesAsync(TRIP_TASK).catch(
      () => false,
    );
  }
}

export async function beginTrip(driverId) {
  if (clearing) await settleWithin(clearing);
  stops = null;
  await writeJson(TRIP_KEY, {
    driverId,
    startedAt: Date.now(),
    lastUploadAt: 0,
  });
  return { background: await startLocationTask() };
}

export async function resumeTrip(driverId) {
  const trip = await readJson(TRIP_KEY);
  if (!trip) return null;

  if (
    trip.driverId !== driverId ||
    Date.now() - trip.startedAt > MAX_TRIP_MS
  ) {
    await endTrip();
    return null;
  }
  return { background: await startLocationTask() };
}

function settleWithin(promise, ms = 5000) {
  let timer;
  return Promise.race([
    promise,
    new Promise((resolve) => {
      timer = setTimeout(resolve, ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

async function removeSavedPosition(driverId) {
  const { data } = await supabase.auth.getSession();
  if (!data?.session) return;

  const { error } = await supabase
    .from("driver_locations")
    .delete()
    .eq("driver_id", driverId);

  if (error) {
    console.warn("Could not clear location:", error.message);
    return;
  }
  await AsyncStorage.removeItem(CLEAR_KEY).catch(() => {});
}

function clearSavedPosition(driverId) {
  const current = removeSavedPosition(driverId)
    .catch((error) => console.warn("Could not clear location:", error?.message))
    .finally(() => {
      if (clearing === current) clearing = null;
    });
  clearing = current;
  return current;
}

export async function tidyTrip(driverId) {
  const trip = await readJson(TRIP_KEY);
  if (trip) {
    if (Date.now() - trip.startedAt > MAX_TRIP_MS) await endTrip();
    return;
  }
  const pending = await readJson(CLEAR_KEY);
  if (pending === driverId && !clearing) await clearSavedPosition(driverId);
}

export async function endTrip() {
  const trip = await readJson(TRIP_KEY);
  generation += 1;
  stops = null;
  if (trip) await writeJson(CLEAR_KEY, trip.driverId);
  await AsyncStorage.removeItem(TRIP_KEY).catch(() => {});
  await stopLocationTask();
  endListeners.forEach((listener) => listener());

  if (!trip) return;

  if (running) await settleWithin(running.promise);

  await clearSavedPosition(trip.driverId);
}

export function onTripEnd(listener) {
  endListeners.add(listener);
  return () => endListeners.delete(listener);
}

export function refreshTripStops() {
  stopsVersion += 1;
  stops = null;
}
