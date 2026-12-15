import type { InitialViewState, LngLat } from '@maplibre/maplibre-react-native';

import type { GeoPoint } from '@/features/apiaries/apiaries';

/** Romania, whole country in view: the starting point before any apiary has a location. */
export const DEFAULT_CENTER: LngLat = [24.97, 45.94];
export const DEFAULT_ZOOM = 5.5;
export const POINT_ZOOM = 14;

export function toLngLat(point: GeoPoint): LngLat {
  return [point.lng, point.lat];
}

/** Starting camera: whole country, one apiary close up, or all apiaries in view. */
export function initialView(points: GeoPoint[]): InitialViewState {
  const first = points[0];
  if (!first) return { center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM };
  if (points.length === 1) return { center: toLngLat(first), zoom: POINT_ZOOM };
  const lngs = points.map((p) => p.lng);
  const lats = points.map((p) => p.lat);
  const [west, east] = [Math.min(...lngs), Math.max(...lngs)];
  const [south, north] = [Math.min(...lats), Math.max(...lats)];
  // Several apiaries on (almost) the same spot: zooming to fit them would be absurdly close.
  if (east - west < 0.002 && north - south < 0.002) {
    return { center: [(west + east) / 2, (south + north) / 2], zoom: POINT_ZOOM };
  }
  return {
    bounds: [west, south, east, north],
    padding: { top: 80, bottom: 80, left: 60, right: 60 },
  };
}
