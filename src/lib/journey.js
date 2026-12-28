// Journey stage definitions shared by driver and parent screens.
//
// pickup = home -> school, drop = school -> home.
// Stages progress linearly; 'scheduled' means the journey exists
// (possibly for a future date) but the driver has not started it.

export const PICKUP = "pickup";
export const DROP = "drop";

export const JOURNEY_STAGE_ORDER = {
  [PICKUP]: [
    "scheduled",
    "en_route_pickup",
    "picked_up",
    "en_route_school",
    "arrived_school",
  ],
  [DROP]: [
    "scheduled",
    "en_route_pickup",
    "picked_up",
    "en_route_home",
    "arrived_home",
  ],
};

const STAGE_LABELS = {
  scheduled: "Journey not started",
  en_route_pickup: {
    [PICKUP]: "Driver on the way to pickup",
    [DROP]: "Van on the way to school",
  },
  picked_up: "Child picked up",
  en_route_school: "On the way to school",
  en_route_home: "On the way home",
  arrived_school: "Dropped at school",
  arrived_home: "Dropped at home",
};

// Button text the driver taps to advance to the NEXT stage.
const NEXT_ACTION_LABELS = {
  scheduled: "Start Journey",
  en_route_pickup: "Mark Picked Up",
  picked_up: {
    [PICKUP]: "On the Way to School",
    [DROP]: "On the Way Home",
  },
  en_route_school: "Mark Dropped at School",
  en_route_home: "Mark Dropped at Home",
};

export function journeyStageLabel(journey) {
  if (!journey) return "No journey scheduled";
  const label = STAGE_LABELS[journey.stage];
  if (typeof label === "string") return label;
  return label?.[journey.direction] || journey.stage;
}

export function nextJourneyStage(journey) {
  if (!journey) return null;
  const order = JOURNEY_STAGE_ORDER[journey.direction] || [];
  const index = order.indexOf(journey.stage);
  if (index < 0 || index === order.length - 1) return null;
  return order[index + 1];
}

export function isJourneyCompleted(journey) {
  if (!journey) return false;
  return (
    journey.stage === "arrived_school" || journey.stage === "arrived_home"
  );
}

export function journeyActionLabel(journey) {
  const next = nextJourneyStage(journey);
  if (!next) return null;
  const label = NEXT_ACTION_LABELS[journey.stage];
  if (typeof label === "string") return label;
  return label?.[journey.direction] || "Update Status";
}

// Local YYYY-MM-DD for today (+ optional day offset).
export function journeyDateString(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatJourneyDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(`${dateStr}T00:00:00`);
  const today = journeyDateString();
  const tomorrow = journeyDateString(1);
  if (dateStr === today) return "Today";
  if (dateStr === tomorrow) return "Tomorrow";
  return date.toLocaleDateString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatJourneyTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
