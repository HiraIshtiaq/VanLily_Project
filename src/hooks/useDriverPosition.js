import * as Location from "expo-location";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Linking } from "react-native";

const FIRST_FIX_MS = 20 * 1000;

export function useDriverPosition() {
  const [position, setPosition] = useState(null);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      let subscription = null;
      let timer = null;

      async function start() {
        const permission = await Location.getForegroundPermissionsAsync();
        if (!active) return;
        if (permission.status !== "granted") {
          setPosition(null);
          setStatus("denied");
          return;
        }
        if (!(await Location.hasServicesEnabledAsync())) {
          if (!active) return;
          setPosition(null);
          setStatus("off");
          return;
        }
        if (!active) return;

        timer = setTimeout(() => {
          setPosition(null);
          setStatus("unavailable");
        }, FIRST_FIX_MS);

        const watch = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 10 * 1000,
            distanceInterval: 20,
          },
          ({ coords }) => {
            if (!active) return;
            clearTimeout(timer);
            setPosition({
              latitude: coords.latitude,
              longitude: coords.longitude,
            });
            setStatus("ready");
          },
        );
        if (active) subscription = watch;
        else watch.remove();
      }

      start().catch(() => {
        clearTimeout(timer);
        if (!active) return;
        setPosition(null);
        setStatus("unavailable");
      });

      return () => {
        active = false;
        clearTimeout(timer);
        subscription?.remove();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [attempt]),
  );

  const enable = useCallback(async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted" && !permission.canAskAgain) {
        await Linking.openSettings();
      }
    } catch {
    }
    setStatus("loading");
    setAttempt((value) => value + 1);
  }, []);

  return { position, status, enable };
}
