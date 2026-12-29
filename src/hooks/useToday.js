import { useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { journeyDateString } from "../lib/journey";

const CHECK_MS = 30 * 1000;

function subscribe(onChange) {
  const timer = setInterval(onChange, CHECK_MS);
  const appState = AppState.addEventListener("change", (state) => {
    if (state === "active") onChange();
  });
  return () => {
    clearInterval(timer);
    appState.remove();
  };
}

const getToday = () => journeyDateString();

export function useToday() {
  return useSyncExternalStore(subscribe, getToday, getToday);
}
