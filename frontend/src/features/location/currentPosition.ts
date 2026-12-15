import * as Location from 'expo-location';

import type { GeoPoint } from '@/features/apiaries/apiaries';

export type PositionResult =
  | { ok: true; point: GeoPoint; accuracyM: number | null }
  | { ok: false; reason: 'denied' | 'unavailable' };

/**
 * The phone's GPS position, foreground only (no background tracking).
 * Tries a fresh fix first, falls back to the last known position (works without signal
 * if the phone had a fix recently).
 */
export async function getCurrentPoint(): Promise<PositionResult> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return { ok: false, reason: 'denied' };
  try {
    const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return {
      ok: true,
      point: { lat: fix.coords.latitude, lng: fix.coords.longitude },
      accuracyM: fix.coords.accuracy,
    };
  } catch {
    const last = await Location.getLastKnownPositionAsync().catch(() => null);
    if (!last) return { ok: false, reason: 'unavailable' };
    return {
      ok: true,
      point: { lat: last.coords.latitude, lng: last.coords.longitude },
      accuracyM: last.coords.accuracy,
    };
  }
}

/** Whether the app may already show the user's position (without asking). */
export async function hasLocationPermission(): Promise<boolean> {
  const { status } = await Location.getForegroundPermissionsAsync();
  return status === 'granted';
}
