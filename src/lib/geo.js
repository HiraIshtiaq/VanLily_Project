const EARTH_RADIUS_KM = 6371;

export const ROAD_FACTOR = 1.3;
export const AVERAGE_SPEED_KMH = 25;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

export function isValidCoord(point) {
  return (
    Number.isFinite(point?.latitude) &&
    Number.isFinite(point?.longitude) &&
    Math.abs(point.latitude) <= 90 &&
    Math.abs(point.longitude) <= 180
  );
}

export function haversineKm(from, to) {
  if (!isValidCoord(from) || !isValidCoord(to)) return null;

  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function estimateMinutes(distanceKm) {
  if (distanceKm == null) return null;
  return ((distanceKm * ROAD_FACTOR) / AVERAGE_SPEED_KMH) * 60;
}

export function measure(from, to) {
  const km = haversineKm(from, to);
  return km == null ? null : { km, minutes: estimateMinutes(km) };
}

export const ESTIMATE_NOTE =
  "Straight-line distances. Times are estimates without live traffic.";

export function formatDistance(distanceKm) {
  if (distanceKm == null) return "";
  const metres = Math.round(distanceKm * 1000);
  return metres < 1000 ? `${metres} m` : `${distanceKm.toFixed(1)} km`;
}

export function formatMinutes(minutes) {
  if (minutes == null) return "";
  if (minutes < 1) return "1 min";
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} min`;
  return `${Math.floor(rounded / 60)} h ${rounded % 60} min`;
}
