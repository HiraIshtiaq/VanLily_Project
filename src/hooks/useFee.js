import { useContext } from "react";
import { FeeContext } from "../context/FeeContext";

export function useFee() {
  const context = useContext(FeeContext);

  if (!context) {
    throw new Error("useFee must be used within FeeProvider");
  }

  return context;
}
