import { useContext } from "react";
import { TransportContext } from "../context/TransportContext";

export function useTransport() {
  const context = useContext(TransportContext);

  if (!context) {
    throw new Error("useTransport must be used within TransportProvider");
  }

  return context;
}
