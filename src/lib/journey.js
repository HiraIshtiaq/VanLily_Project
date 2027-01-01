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

export function journeyHistoryLabel(journey, today) {
  if (journey.journey_date < today && !isJourneyCompleted(journey)) {
    return "Not completed";
  }
  return journeyStageLabel(journey);
}

export const CHILD_STATUS_BY_STAGE = {
  en_route_pickup: "Driver on the way",
  picked_up: "Picked Up",
  en_route_school: "On the way to school",
  en_route_home: "On the way home",
  arrived_school: "Arrived at school",
  arrived_home: "Arrived home",
};

export function childStatusForDay(child, journeys, today) {
  if (!child.driverId) return child.status;

  const started = (journeys || []).filter(
    (journey) =>
      String(journey.child_id) === String(child.id) &&
      journey.journey_date === today &&
      CHILD_STATUS_BY_STAGE[journey.stage],
  );
  const current =
    started.find((journey) => !isJourneyCompleted(journey)) ||
    started.find((journey) => journey.direction === DROP) ||
    started[0];

  if (current) return CHILD_STATUS_BY_STAGE[current.stage];
  return Object.values(CHILD_STATUS_BY_STAGE).includes(child.status)
    ? "Assigned"
    : child.status;
}

export function journeyDateString(value) {
  const date = value ? new Date(value) : new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatJourneyDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(`${dateStr}T00:00:00`);
  if (dateStr === journeyDateString()) return "Today";
  return date.toLocaleDateString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatTimeAgo(iso, now = Date.now()) {
  if (!iso) return "";
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  return `at ${formatJourneyTime(iso)}`;
}

export function formatJourneyTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
