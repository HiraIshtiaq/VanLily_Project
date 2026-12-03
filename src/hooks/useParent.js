import { useContext } from "react";
import { ParentContext } from "../context/ParentContext";

export default function useParent() {
  const context = useContext(ParentContext);
  if (!context) {
    throw new Error("useParent must be used inside ParentProvider");
  }
  return context;
}
