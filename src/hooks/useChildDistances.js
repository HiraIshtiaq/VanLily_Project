import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { measure } from "../lib/geo";
import { journeyDateString } from "../lib/journey";
import { supabase } from "../lib/supabase";
import { useToday } from "./useToday";

const REFRESH_MS = 60 * 1000;
const STALE_MS = 7 * 60 * 1000;

export function useChildDistances(childrenList) {
  const today = useToday();
  const [state, setState] = useState({
    loading: true,
    locations: {},
    schools: {},
    journeys: [],
    checkedAt: 0,
  });

  const unique = (values) => [...new Set(values.filter(Boolean))].sort().join();
  const driverKey = unique(childrenList.map((child) => child.driverId));
  const schoolKey = unique(childrenList.map((child) => child.schoolId));
  const childKey = unique(childrenList.map((child) => child.id));

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const none = Promise.resolve({ data: [], error: null });

      async function load() {
        const [locationsRes, schoolsRes, journeysRes] = await Promise.all([
          driverKey
            ? supabase
                .from("driver_locations")
                .select("driver_id, latitude, longitude, updated_at")
                .in("driver_id", driverKey.split(","))
            : none,
          schoolKey
            ? supabase
                .from("schools")
                .select("id, latitude, longitude")
                .in("id", schoolKey.split(","))
            : none,
          childKey
            ? supabase
                .from("journeys")
                .select("id, child_id, direction, stage, journey_date")
                .in("child_id", childKey.split(","))
                .eq("journey_date", today)
            : none,
        ]);

        if (!active) return;

        const error =
          locationsRes.error || schoolsRes.error || journeysRes.error;
        if (error) {
          console.warn("Could not load van distance:", error.message);
          setState((previous) => ({
            ...previous,
            loading: false,
            checkedAt: Date.now(),
          }));
          return;
        }

        setState({
          loading: false,
          locations: Object.fromEntries(
            locationsRes.data.map((row) => [row.driver_id, row]),
          ),
          schools: Object.fromEntries(
            schoolsRes.data.map((row) => [row.id, row]),
          ),
          journeys: journeysRes.data,
          checkedAt: Date.now(),
        });
      }

      load();
      const timer = setInterval(load, REFRESH_MS);
      return () => {
        active = false;
        clearInterval(timer);
      };
    }, [driverKey, schoolKey, childKey, today]),
  );

  const byChild = useMemo(() => {
    const result = {};
    for (const child of childrenList) {
      const saved = state.locations[child.driverId];
      const location =
        saved && journeyDateString(saved.updated_at) === today ? saved : null;
      const school = state.schools[child.schoolId] || null;
      const home = {
        latitude: child.pickupLatitude,
        longitude: child.pickupLongitude,
      };
      const journeys = state.journeys.filter(
        (journey) =>
          String(journey.child_id) === String(child.id) &&
          journey.journey_date === today,
      );

      result[child.id] = {
        location,
        school,
        stale: location
          ? state.checkedAt - new Date(location.updated_at).getTime() > STALE_MS
          : false,
        journey:
          journeys.find(
            (journey) => !/^(scheduled|arrived_)/.test(journey.stage),
          ) || null,
        toHome: measure(location, home),
        toSchool: measure(location, school),
        homeToSchool: measure(home, school),
        checkedAt: state.checkedAt,
      };
    }
    return result;
  }, [childrenList, state, today]);

  return { loading: state.loading, byChild };
}
