import { DROP, PICKUP } from "./journey";
import {
  estimateMinutes,
  formatDistance,
  haversineKm,
  isValidCoord,
} from "./geo";

export const ARRIVAL_THRESHOLD_MINUTES = 5;
export const REPEAT_AFTER_MS = 5 * 60 * 1000;
export const MAX_ALERTS_PER_STOP = 3;

const DESTINATIONS = {
  [PICKUP]: {
    en_route_pickup: "home",
    picked_up: "school",
    en_route_school: "school",
  },
  [DROP]: {
    en_route_pickup: "school",
    picked_up: "home",
    en_route_home: "home",
  },
};

export function journeyDestination(journey) {
  return DESTINATIONS[journey?.direction]?.[journey?.stage] || null;
}

export function activeJourney(journeys, childId, today) {
  return (
    (journeys || []).find(
      (journey) =>
        String(journey.child_id) === String(childId) &&
        journey.journey_date === today &&
        journeyDestination(journey) !== null,
    ) || null
  );
}

export function alertKey(journey) {
  return `${journey.id}:${journeyDestination(journey)}`;
}

export function shouldSendAlert({ minutes, record, now }) {
  if (minutes == null || minutes > ARRIVAL_THRESHOLD_MINUTES) return false;
  if (!record) return true;
  if (record.count >= MAX_ALERTS_PER_STOP) return false;
  return now - record.sentAt >= REPEAT_AFTER_MS;
}

function buildMessage({ childName, destination, stage, minutes, distanceKm }) {
  const name = childName || "your child";
  const place = destination === "home" ? "your home" : "school";
  const reason =
    stage === "en_route_pickup" ? `to pick up ${name}` : `with ${name}`;
  const rounded = Math.round(minutes);

  if (rounded < 1) {
    return `The van is arriving at ${place} ${reason}.`;
  }
  return `The van is about ${rounded} ${rounded === 1 ? "minute" : "minutes"} away from ${place} ${reason} (about ${formatDistance(distanceKm)}).`;
}

export function dueAlerts({ position, stops, log, now }) {
  if (!isValidCoord(position)) return [];

  const due = [];
  for (const stop of stops) {
    const destination = journeyDestination(stop.journey);
    if (!destination || !stop.parentId) continue;

    const distanceKm = haversineKm(position, stop[destination]);
    const minutes = estimateMinutes(distanceKm);
    const key = alertKey(stop.journey);

    if (!shouldSendAlert({ minutes, record: log[key], now })) continue;

    due.push({
      key,
      row: {
        recipient_id: stop.parentId,
        recipient_role: "parent",
        title:
          destination === "home"
            ? "Van Arriving at Home"
            : "Van Arriving at School",
        message: buildMessage({
          childName: stop.childName,
          destination,
          stage: stop.journey.stage,
          minutes,
          distanceKm,
        }),
        type: "arrival",
        related_id: String(stop.childId),
        is_read: false,
      },
    });
  }
  return due;
}
