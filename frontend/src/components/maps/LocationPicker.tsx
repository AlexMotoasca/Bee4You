import {
  Camera,
  type CameraRef,
  Map,
  Marker,
  UserLocation,
} from '@maplibre/maplibre-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BigButton, ErrorText, Muted } from '@/components/ui';
import { type GeoPoint, roundPoint } from '@/features/apiaries/apiaries';
import { getCurrentPoint, hasLocationPermission } from '@/features/location/currentPosition';
import { initialView, POINT_ZOOM, toLngLat } from '@/features/map/view';
import { format, useI18n } from '@/i18n';
import { env } from '@/lib/env';
import { colors, radius } from '@/theme/tokens';

import { ApiaryPin } from './ApiaryPin';

type Props = {
  value: GeoPoint | null;
  onChange: (point: GeoPoint) => void;
  /** Other pins to show for orientation (e.g. the user's other apiaries). */
  others?: GeoPoint[];
  height?: number;
  /** Take all the space the parent gives (full-screen picker) instead of a fixed height. */
  fill?: boolean;
};

/**
 * Pick where an apiary is: tap the map, or use the phone's GPS.
 * Works offline for GPS; the map background needs signal (or a downloaded area).
 */
export function LocationPicker({ value, onChange, others = [], height = 320, fill }: Props) {
  const { t } = useI18n();
  const camera = useRef<CameraRef>(null);
  const [view] = useState(() => initialView(value ? [value] : others));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [showMe, setShowMe] = useState(false);

  useEffect(() => {
    hasLocationPermission()
      .then(setShowMe)
      .catch(() => setShowMe(false));
  }, []);

  function pick(point: GeoPoint) {
    setError(null);
    onChange(roundPoint(point));
  }

  async function useMyLocation() {
    setBusy(true);
    setError(null);
    try {
      const result = await getCurrentPoint();
      if (!result.ok) {
        setError(result.reason === 'denied' ? t.map.permissionDenied : t.map.noFix);
        return;
      }
      setShowMe(true);
      setAccuracy(result.accuracyM);
      pick(result.point);
      camera.current?.easeTo({ center: toLngLat(result.point), zoom: POINT_ZOOM, duration: 600 });
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles.wrap, fill && styles.fill]}>
      <View style={[styles.mapBox, fill ? styles.fill : { height }]}>
        <Map
          style={styles.map}
          mapStyle={env.mapStyleUrl}
          attribution
          logo={false}
          touchRotate={false}
          touchPitch={false}
          onPress={(e) => pick({ lng: e.nativeEvent.lngLat[0], lat: e.nativeEvent.lngLat[1] })}
        >
          <Camera ref={camera} initialViewState={view} />
          {showMe ? <UserLocation accuracy /> : null}
          {others.map((p) => (
            <Marker key={`${p.lat},${p.lng}`} lngLat={toLngLat(p)} anchor="bottom">
              <View style={styles.otherDot} />
            </Marker>
          ))}
          {value ? (
            <Marker id="picked" lngLat={toLngLat(value)} anchor="bottom">
              <ApiaryPin />
            </Marker>
          ) : null}
        </Map>
      </View>
      <Muted>
        {value
          ? format(t.map.pickedAt, {
              lat: value.lat.toFixed(5),
              lng: value.lng.toFixed(5),
            }) + (accuracy ? ` (± ${Math.round(accuracy)} m)` : '')
          : t.map.tapToPick}
      </Muted>
      <BigButton variant="secondary" label={`📍 ${t.map.useMyLocation}`} onPress={useMyLocation} busy={busy} />
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  fill: { flex: 1 },
  mapBox: {
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.border,
  },
  map: { flex: 1 },
  otherDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.textMuted,
    borderWidth: 2,
    borderColor: colors.surface,
  },
});
