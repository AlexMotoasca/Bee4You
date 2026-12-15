import { useQuery } from '@powersync/react-native';

import { db } from '@/db/powersync';
import { newId, nowIso } from '@/lib/ids';

export type ApiaryKind = 'permanent' | 'temporary';
export const APIARY_KINDS: readonly ApiaryKind[] = ['permanent', 'temporary'];

/** A point on the map. The location belongs to the apiary; hives are wherever their apiary is. */
export type GeoPoint = { lat: number; lng: number };

export type ApiaryRow = {
  id: string;
  name: string;
  kind: ApiaryKind;
  lat: number | null;
  lng: number | null;
  notes: string | null;
  lat: number | null;
  lng: number | null;
  colony_count: number;
};

/** Hives currently at an apiary = open placements of non-deleted colonies. */
const COLONY_COUNT = `(SELECT count(*) FROM colony_placements p
   JOIN colonies c ON c.id = p.colony_id
  WHERE p.apiary_id = a.id AND p.ended_at IS NULL AND p.deleted_at IS NULL
    AND c.deleted_at IS NULL)`;

const APIARY_COLUMNS = `a.id, a.name, a.kind, a.notes, a.lat, a.lng, ${COLONY_COUNT} AS colony_count`;

export function useApiaries() {
  return useQuery<ApiaryRow>(
<<<<<<< Updated upstream
    `SELECT a.id, a.name, a.kind, a.lat, a.lng, a.notes, ${COLONY_COUNT} AS colony_count
=======
    `SELECT ${APIARY_COLUMNS}
>>>>>>> Stashed changes
       FROM apiaries a
      WHERE a.deleted_at IS NULL
      ORDER BY a.name COLLATE NOCASE`,
  );
}

export function useApiary(apiaryId: string) {
  const result = useQuery<ApiaryRow>(
<<<<<<< Updated upstream
    `SELECT a.id, a.name, a.kind, a.lat, a.lng, a.notes, ${COLONY_COUNT} AS colony_count
       FROM apiaries a WHERE a.id = ? AND a.deleted_at IS NULL`,
=======
    `SELECT ${APIARY_COLUMNS} FROM apiaries a WHERE a.id = ? AND a.deleted_at IS NULL`,
>>>>>>> Stashed changes
    [apiaryId],
  );
  return { ...result, apiary: result.data[0] ?? null };
}

<<<<<<< Updated upstream
export type NewApiary = {
  name: string;
  kind: ApiaryKind;
  lat?: number | null;
  lng?: number | null;
  notes: string | null;
};
=======
export function pointOf(apiary: Pick<ApiaryRow, 'lat' | 'lng'>): GeoPoint | null {
  return apiary.lat !== null && apiary.lng !== null ? { lat: apiary.lat, lng: apiary.lng } : null;
}

/** ~10 cm precision is plenty; keeps synced values short and stable. */
export function roundPoint(point: GeoPoint): GeoPoint {
  const r = (v: number) => Math.round(v * 1e6) / 1e6;
  return { lat: r(point.lat), lng: r(point.lng) };
}

export type NewApiary = { name: string; kind: ApiaryKind; notes: string | null; location: GeoPoint | null };
>>>>>>> Stashed changes

/** Writes locally; the upload connector sends it to the server when online. */
export async function createApiary(userId: string, input: NewApiary): Promise<string> {
  const id = newId();
  const now = nowIso();
  const point = input.location ? roundPoint(input.location) : null;
  await db.execute(
<<<<<<< Updated upstream
    `INSERT INTO apiaries (id, owner_id, name, kind, lat, lng, notes, created_at, updated_at, client_updated_at)
=======
    `INSERT INTO apiaries (id, owner_id, name, kind, notes, lat, lng, created_at, updated_at,
                           client_updated_at)
>>>>>>> Stashed changes
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      input.name.trim(),
      input.kind,
<<<<<<< Updated upstream
      input.lat ?? null,
      input.lng ?? null,
      input.notes?.trim() || null,
=======
      input.notes?.trim() || null,
      point?.lat ?? null,
      point?.lng ?? null,
>>>>>>> Stashed changes
      now,
      now,
      now,
    ],
  );
  return id;
}

<<<<<<< Updated upstream
export async function updateApiary(apiaryId: string, input: NewApiary): Promise<void> {
  const now = nowIso();
  await db.execute(
    `UPDATE apiaries
        SET name = ?, kind = ?, lat = ?, lng = ?, notes = ?, updated_at = ?, client_updated_at = ?
      WHERE id = ? AND deleted_at IS NULL`,
    [
      input.name.trim(),
      input.kind,
      input.lat ?? null,
      input.lng ?? null,
      input.notes?.trim() || null,
      now,
      now,
      apiaryId,
    ],
  );
}

/** Soft-delete the apiary (FrontendArchitect.md §4.2). */
export async function deleteApiary(apiaryId: string): Promise<void> {
  const now = nowIso();
  await db.execute(
    `UPDATE apiaries SET deleted_at = ?, updated_at = ?, client_updated_at = ?
      WHERE id = ? AND deleted_at IS NULL`,
    [now, now, now, apiaryId],
  );
}

/** Parse optional coordinate string: '' -> null, valid number in range -> number, invalid -> undefined. */
export function parseCoordinate(raw: string, min: number, max: number): number | null | undefined {
  const value = raw.trim().replace(',', '.');
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return undefined;
  return parsed;
}
=======
/** Set or move an apiary's pin. lat and lng always change together (the server requires it). */
export async function setApiaryLocation(apiaryId: string, location: GeoPoint): Promise<void> {
  const point = roundPoint(location);
  const now = nowIso();
  await db.execute(
    'UPDATE apiaries SET lat = ?, lng = ?, updated_at = ?, client_updated_at = ? WHERE id = ?',
    [point.lat, point.lng, now, now, apiaryId],
  );
}
>>>>>>> Stashed changes
