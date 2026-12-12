import * as Location from 'expo-location';

export type Coords = { lat: number; lng: number };

const PERMISSION_WAIT_MS = 10_000;

function within<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([promise, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);
}

async function hasPermission(): Promise<boolean> {
  const perm = await Location.getForegroundPermissionsAsync();
  if (perm.granted) return true;
  if (!perm.canAskAgain) return false;
  return (await Location.requestForegroundPermissionsAsync()).granted;
}

// One permission request per app session: an unanswered prompt is waited for once (10 s), after
// that searches go ahead immediately and pick up the answer whenever the user gives it.
let permission: Promise<boolean> | null = null;
let waitedOut = false;

/**
 * Best-effort current position for ranking by distance.
 * Never blocks search: on denial, error, an unanswered permission prompt or slowness it resolves to null.
 */
export async function getCoords(timeoutMs = 4000): Promise<Coords | null> {
  try {
    if (!permission) permission = hasPermission().catch(() => false);
    const granted = await within(permission, waitedOut ? 50 : PERMISSION_WAIT_MS);
    if (granted === null) {
      waitedOut = true;
      return null;
    }
    if (!granted) {
      permission = null; // re-check next time (the user may enable it in settings)
      return null;
    }

    const last = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 });
    if (last) return { lat: last.coords.latitude, lng: last.coords.longitude };

    const fresh = await within(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), timeoutMs);
    return fresh ? { lat: fresh.coords.latitude, lng: fresh.coords.longitude } : null;
  } catch {
    return null;
  }
}

/** Address → coordinates via the OS geocoder. Null on web, offline or no match. */
export async function geocodeAddress(address: string): Promise<Coords | null> {
  if (!address.trim()) return null;
  try {
    const [hit] = await Location.geocodeAsync(address);
    return hit ? { lat: hit.latitude, lng: hit.longitude } : null;
  } catch {
    return null;
  }
}
