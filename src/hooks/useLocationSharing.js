import { useContext } from "react";
import { LocationContext } from "../context/LocationContext";

export function useLocationSharing() {
  const context = useContext(LocationContext);

  if (!context) {
    throw new Error("useLocationSharing must be used within LocationProvider");
  }

  return context;
}
