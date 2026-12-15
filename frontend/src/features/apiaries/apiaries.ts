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
  colony_count: number;
  /** Newest note / treatment / harvest at this apiary (ISO-ish text), or null. */
  last_activity: string | null;
  created_at: string | null;
};

/** Hives currently at an apiary = open placements of non-deleted colonies. */
const COLONY_COUNT = `(SELECT count(*) FROM colony_placements p
   JOIN colonies c ON c.id = p.colony_id
  WHERE p.apiary_id = a.id AND p.ended_at IS NULL AND p.deleted_at IS NULL
    AND c.deleted_at IS NULL)`;

/** max() over three scalar subqueries; '' stands in for "none" so one NULL does not hide the rest. */
const LAST_ACTIVITY = `nullif(max(
    coalesce((SELECT max(replace(n.noted_at, ' ', 'T')) FROM colony_notes n
               WHERE n.apiary_id = a.id AND n.deleted_at IS NULL), ''),
    coalesce((SELECT max(replace(t.treated_at, ' ', 'T')) FROM treatments t
               WHERE t.apiary_id = a.id AND t.deleted_at IS NULL), ''),
    coalesce((SELECT max(replace(h.harvested_at, ' ', 'T')) FROM harvests h
               WHERE h.apiary_id = a.id AND h.deleted_at IS NULL), '')), '')`;

const APIARY_COLUMNS = `a.id, a.name, a.kind, a.notes, a.lat, a.lng, a.created_at, ${COLONY_COUNT} AS colony_count,
  ${LAST_ACTIVITY} AS last_activity`;

export function useApiaries() {
  return useQuery<ApiaryRow>(
    `SELECT ${APIARY_COLUMNS}
       FROM apiaries a
      WHERE a.deleted_at IS NULL
      ORDER BY a.name COLLATE NOCASE`,
  );
}

export function useApiary(apiaryId: string) {
  const result = useQuery<ApiaryRow>(
    `SELECT ${APIARY_COLUMNS} FROM apiaries a WHERE a.id = ? AND a.deleted_at IS NULL`,
    [apiaryId],
  );
  return { ...result, apiary: result.data[0] ?? null };
}

export function pointOf(apiary: Pick<ApiaryRow, 'lat' | 'lng'>): GeoPoint | null {
  return apiary.lat !== null && apiary.lng !== null ? { lat: apiary.lat, lng: apiary.lng } : null;
}

/** ~10 cm precision is plenty; keeps synced values short and stable. */
export function roundPoint(point: GeoPoint): GeoPoint {
  const r = (v: number) => Math.round(v * 1e6) / 1e6;
  return { lat: r(point.lat), lng: r(point.lng) };
}

export type NewApiary = { name: string; kind: ApiaryKind; notes: string | null; location: GeoPoint | null };

/** Writes locally; the upload connector sends it to the server when online. */
export async function createApiary(userId: string, input: NewApiary): Promise<string> {
  const id = newId();
  const now = nowIso();
  const point = input.location ? roundPoint(input.location) : null;
  await db.execute(
    `INSERT INTO apiaries (id, owner_id, name, kind, notes, lat, lng, created_at, updated_at,
                           client_updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      input.name.trim(),
      input.kind,
      input.notes?.trim() || null,
      point?.lat ?? null,
      point?.lng ?? null,
      now,
      now,
      now,
    ],
  );
  return id;
}

/** Edit name, kind, notes and location. lat and lng always change together (the server requires it). */
export async function updateApiary(apiaryId: string, input: NewApiary): Promise<void> {
  const point = input.location ? roundPoint(input.location) : null;
  const now = nowIso();
  await db.execute(
    `UPDATE apiaries
        SET name = ?, kind = ?, lat = ?, lng = ?, notes = ?, updated_at = ?, client_updated_at = ?
      WHERE id = ? AND deleted_at IS NULL`,
    [
      input.name.trim(),
      input.kind,
      point?.lat ?? null,
      point?.lng ?? null,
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

/** Set or move an apiary's pin. lat and lng always change together (the server requires it). */
export async function setApiaryLocation(apiaryId: string, location: GeoPoint): Promise<void> {
  const point = roundPoint(location);
  const now = nowIso();
  await db.execute(
    'UPDATE apiaries SET lat = ?, lng = ?, updated_at = ?, client_updated_at = ? WHERE id = ?',
    [point.lat, point.lng, now, now, apiaryId],
  );
}
