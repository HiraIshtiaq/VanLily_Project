import { Alert } from "react-native";
import { supabase } from "./supabase";

export async function acceptStudentRequest(requestId, kind) {
  const { error } = await supabase.rpc("accept_student_request", {
    request_id: requestId,
    kind,
  });

  if (error) {
    console.warn("Could not accept request:", error.message);
    throw error;
  }
}

async function endTransportService(childId) {
  const { error } = await supabase.rpc("end_transport_service", {
    target_child: childId,
  });

  if (!error) return true;

  console.warn("Could not end service:", error.message);
  Alert.alert(
    "Service Not Ended",
    error.message === "JOURNEY_ACTIVE"
      ? "A journey is still active for this student. Complete it first, then end the service."
      : "The service could not be ended. Check your connection and try again.",
  );
  return false;
}

export function confirmEndService({ childId, message, onStart, onEnd }) {
  Alert.alert("End Transport Service?", message, [
    { text: "Cancel", style: "cancel" },
    {
      text: "End Service",
      style: "destructive",
      onPress: async () => {
        onStart();
        let ended = false;
        try {
          ended = await endTransportService(childId);
        } finally {
          onEnd(ended);
        }
      },
    },
  ]);
}
