import { haversineKm } from "./geo";
import { withTimeout } from "./timeout";

const SEARCH_URL = "https://nominatim.openstreetmap.org/search";
const REQUEST_GAP_MS = 1100;
const FETCH_LIMIT = 40;
const SHOW_LIMIT = 15;
const ENOUGH_RESULTS = 5;

const CLOSE = 0.014;
const NEAR = 0.055;
const REGION = 0.4;

let lastRequestAt = 0;

async function request(text, center, halfSize) {
  const wait = lastRequestAt + REQUEST_GAP_MS - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastRequestAt = Date.now();

  let url =
    `${SEARCH_URL}?format=jsonv2&accept-language=en&limit=${FETCH_LIMIT}` +
    `&q=${encodeURIComponent(text)}`;

  if (halfSize) {
    const { latitude, longitude } = center;
    const dLon =
      halfSize / Math.max(Math.cos((latitude * Math.PI) / 180), 0.2);
    url +=
      `&viewbox=${longitude - dLon},${latitude + halfSize},` +
      `${longitude + dLon},${latitude - halfSize}&bounded=1`;
  }

  return withTimeout(async (signal) => {
    const response = await fetch(url, {
      headers: { "User-Agent": "VanLily/1.0 (school van app)" },
      signal,
    });
    if (!response.ok) throw new Error(`Search failed (${response.status})`);
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  });
}

function toPlaces(rows, center) {
  const places = [];

  for (const row of rows) {
    const parts = (row.display_name || "").split(",");
    const place = {
      id: row.place_id,
      label: parts[0].trim(),
      address: parts.slice(1).join(",").trim(),
      latitude: parseFloat(row.lat),
      longitude: parseFloat(row.lon),
    };
    if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) {
      continue;
    }
    const duplicate = places.some(
      (other) =>
        other.id === place.id ||
        (other.label === place.label && haversineKm(other, place) < 0.1),
    );
    if (!duplicate) {
      places.push({ ...place, distanceKm: haversineKm(center, place) });
    }
  }

  if (center) places.sort((a, b) => a.distanceKm - b.distanceKm);
  return places.slice(0, SHOW_LIMIT);
}

export async function searchPlaces(text, center, { wide = false } = {}) {
  if (wide || !center) return toPlaces(await request(text), center);

  const near = await request(text, center, NEAR);

  if (near.length >= FETCH_LIMIT) {
    const close = await request(text, center, CLOSE);
    return toPlaces([...close, ...near], center);
  }
  if (near.length < ENOUGH_RESULTS) {
    const region = await request(text, center, REGION);
    return toPlaces([...near, ...region], center);
  }
  return toPlaces(near, center);
}
