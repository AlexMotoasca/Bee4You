import { pointOf, roundPoint } from '@/features/apiaries/apiaries';
import { DEFAULT_CENTER, DEFAULT_ZOOM, initialView, POINT_ZOOM } from '@/features/map/view';

jest.mock('@powersync/react-native', () => ({ useQuery: jest.fn() }));
jest.mock('@/db/powersync', () => ({ db: {} }));
jest.mock('expo-crypto', () => ({ randomUUID: () => '00000000-0000-4000-8000-000000000000' }));

describe('initial map view', () => {
  it('shows Romania when no apiary has a location', () => {
    expect(initialView([])).toEqual({ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM });
  });

  it('zooms in on a single apiary (lng, lat order)', () => {
    expect(initialView([{ lat: 46.77, lng: 23.59 }])).toEqual({ center: [23.59, 46.77], zoom: POINT_ZOOM });
  });

  it('fits all apiaries into view', () => {
    const view = initialView([
      { lat: 46.77, lng: 23.59 },
      { lat: 44.43, lng: 26.1 },
    ]);
    expect(view).toMatchObject({ bounds: [23.59, 44.43, 26.1, 46.77] });
  });

  it('does not zoom absurdly close when apiaries share a spot', () => {
    const view = initialView([
      { lat: 46.77, lng: 23.59 },
      { lat: 46.7701, lng: 23.5901 },
    ]);
    expect(view).toMatchObject({ zoom: POINT_ZOOM });
  });
});

describe('apiary points', () => {
  it('needs both coordinates', () => {
    expect(pointOf({ lat: 46.7, lng: null })).toBeNull();
    expect(pointOf({ lat: 46.7, lng: 23.5 })).toEqual({ lat: 46.7, lng: 23.5 });
  });

  it('rounds to 6 decimals (~10 cm)', () => {
    expect(roundPoint({ lat: 46.123456789, lng: 23.987654321 })).toEqual({ lat: 46.123457, lng: 23.987654 });
  });
});
