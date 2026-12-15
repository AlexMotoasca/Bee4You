import { Camera, Map, Marker, UserLocation } from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import { type ApiaryRow, type GeoPoint, pointOf } from '@/features/apiaries/apiaries';
import { hasLocationPermission } from '@/features/location/currentPosition';
import { initialView, toLngLat } from '@/features/map/view';
import { env } from '@/lib/env';

import { ApiaryPin } from './ApiaryPin';

type Props = {
  apiaries: ApiaryRow[];
  onApiaryPress?: (apiaryId: string) => void;
  /** Long-press on an empty spot, e.g. to create an apiary there. */
  onLongPress?: (point: GeoPoint) => void;
  interactive?: boolean;
};

/** OpenStreetMap-based map (MapLibre + OpenFreeMap) with one pin per located apiary. */
export function ApiariesMap({ apiaries, onApiaryPress, onLongPress, interactive = true }: Props) {
  const located = useMemo(
    () =>
      apiaries.flatMap((a) => {
        const point = pointOf(a);
        return point ? [{ apiary: a, point }] : [];
      }),
    [apiaries],
  );
  // Computed once: the camera starts around the apiaries, then the user is free to pan.
  const [view] = useState(() => initialView(located.map((l) => l.point)));
  const [showMe, setShowMe] = useState(false);

  useEffect(() => {
    hasLocationPermission()
      .then(setShowMe)
      .catch(() => setShowMe(false));
  }, []);

  return (
    <Map
      style={styles.map}
      mapStyle={env.mapStyleUrl}
      attribution
      logo={false}
      compass
      dragPan={interactive}
      touchZoom={interactive}
      touchRotate={false}
      touchPitch={false}
      onLongPress={
        onLongPress
          ? (e) => onLongPress({ lng: e.nativeEvent.lngLat[0], lat: e.nativeEvent.lngLat[1] })
          : undefined
      }
    >
      <Camera initialViewState={view} />
      {showMe ? <UserLocation accuracy /> : null}
      {located.map(({ apiary, point }) => (
        <Marker
          key={apiary.id}
          id={apiary.id}
          lngLat={toLngLat(point)}
          anchor="bottom"
          onPress={onApiaryPress ? () => onApiaryPress(apiary.id) : undefined}
        >
          <ApiaryPin label={apiary.name} count={apiary.colony_count} />
        </Marker>
      ))}
    </Map>
  );
}

const styles = StyleSheet.create({ map: { flex: 1 } });
