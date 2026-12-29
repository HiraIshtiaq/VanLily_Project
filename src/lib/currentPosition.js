import * as Location from "expo-location";

const TIMEOUT_MS = 20 * 1000;

export function getPositionWithTimeout(timeoutMs = TIMEOUT_MS) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("GPS timed out")), timeoutMs);
  });
  return Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
    timeout,
  ]).finally(() => clearTimeout(timer));
}
