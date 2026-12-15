import { useQuery } from '@powersync/react-native';

import { db } from '@/db/powersync';
import { newId, nowIso } from '@/lib/ids';

export type ColonyMode = 'stationary' | 'migratory';
export const COLONY_MODES: readonly ColonyMode[] = ['stationary', 'migratory'];
export type ColonyStatus = 'active' | 'dead' | 'sold' | 'merged';
export const COLONY_STATUSES: readonly ColonyStatus[] = ['active', 'dead', 'sold', 'merged'];

export type ColonyListRow = {
  id: string;
  label: string;
  number: number | null;
  status: ColonyStatus;
  /** Newest note / treatment / harvest for this hive, or null. */
  last_activity: string | null;
  /** Newest harvest for this hive, or null (drives the smart harvest mark). */
  harvest_at: string | null;
};

/** Per-hive extras for list queries (alias `c` = colonies). Timestamps normalized to "T". */
const COLONY_LAST_ACTIVITY = `nullif(max(
    coalesce((SELECT max(replace(n.noted_at, ' ', 'T')) FROM colony_notes n
               WHERE n.colony_id = c.id AND n.deleted_at IS NULL), ''),
    coalesce((SELECT max(replace(t.treated_at, ' ', 'T')) FROM treatments t
               WHERE t.colony_id = c.id AND t.deleted_at IS NULL), ''),
    coalesce((SELECT max(replace(h.harvested_at, ' ', 'T')) FROM harvests h
               WHERE h.colony_id = c.id AND h.deleted_at IS NULL), '')), '')`;
const COLONY_HARVEST_AT = `(SELECT max(replace(h.harvested_at, ' ', 'T')) FROM harvests h
   WHERE h.colony_id = c.id AND h.deleted_at IS NULL)`;
const COLONY_EXTRAS = `${COLONY_LAST_ACTIVITY} AS last_activity, ${COLONY_HARVEST_AT} AS harvest_at`;

export type AllColonyRow = ColonyListRow & {
  mode: ColonyMode;
  apiary_id: string | null;
  apiary_name: string | null;
};

/** All non-deleted hives across all apiaries, with their current site. */
export function useAllColonies() {
  return useQuery<AllColonyRow>(
    `SELECT c.id, c.label, c.number, c.status, c.mode,
            p.apiary_id AS apiary_id, a.name AS apiary_name, ${COLONY_EXTRAS}
       FROM colonies c
       LEFT JOIN colony_placements p
         ON p.colony_id = c.id AND p.ended_at IS NULL AND p.deleted_at IS NULL
       LEFT JOIN apiaries a ON a.id = p.apiary_id AND a.deleted_at IS NULL
      WHERE c.deleted_at IS NULL
      ORDER BY c.number IS NULL, c.number, c.label COLLATE NOCASE`,
  );
}

/** Hives currently placed at an apiary (open placement). */
export function useColoniesAt(apiaryId: string) {
  return useQuery<ColonyListRow>(
    `SELECT c.id, c.label, c.number, c.status, ${COLONY_EXTRAS}
       FROM colony_placements p
       JOIN colonies c ON c.id = p.colony_id
      WHERE p.apiary_id = ? AND p.ended_at IS NULL AND p.deleted_at IS NULL
        AND c.deleted_at IS NULL
      ORDER BY c.number IS NULL, c.number, c.label COLLATE NOCASE`,
    [apiaryId],
  );
}

export type ColonyRow = {
  id: string;
  label: string;
  number: number | null;
  mode: ColonyMode;
  status: ColonyStatus;
  queen_year: number | null;
  notes: string | null;
  apiary_id: string | null;
  apiary_name: string | null;
};

export function useColony(colonyId: string) {
  const result = useQuery<ColonyRow>(
    `SELECT c.id, c.label, c.number, c.mode, c.status, c.queen_year, c.notes,
            p.apiary_id AS apiary_id, a.name AS apiary_name
       FROM colonies c
       LEFT JOIN colony_placements p
         ON p.colony_id = c.id AND p.ended_at IS NULL AND p.deleted_at IS NULL
       LEFT JOIN apiaries a ON a.id = p.apiary_id
      WHERE c.id = ? AND c.deleted_at IS NULL`,
    [colonyId],
  );
  return { ...result, colony: result.data[0] ?? null };
}

export type HistoryKind = 'placement' | 'treatment' | 'harvest' | 'note';
export type HistoryRow = {
  kind: HistoryKind;
  id: string;
  at: string;
  ended_at: string | null;
  apiary_name: string | null;
  detail: string | null;
};

/**
 * Everything that happened to a hive, newest first. Each entry shows the apiary where IT
 * happened (its own apiary_id), so history stays right after moves.
 * PowerSync timestamps use a space, local ones a "T": normalize before sorting.
 */
export function useColonyHistory(colonyId: string) {
  return useQuery<HistoryRow>(
    `SELECT * FROM (
       SELECT 'placement' AS kind, p.id, p.started_at AS at, p.ended_at, a.name AS apiary_name,
              NULL AS detail
         FROM colony_placements p LEFT JOIN apiaries a ON a.id = p.apiary_id
        WHERE p.colony_id = ?1 AND p.deleted_at IS NULL
       UNION ALL
       SELECT 'treatment', t.id, t.treated_at, NULL, a.name,
              t.product_name || ' · ' || t.amount || ' ' || t.unit
         FROM treatments t LEFT JOIN apiaries a ON a.id = t.apiary_id
        WHERE t.colony_id = ?1 AND t.deleted_at IS NULL
       UNION ALL
       SELECT 'harvest', h.id, h.harvested_at, NULL, a.name, h.quantity || ' ' || h.unit
         FROM harvests h LEFT JOIN apiaries a ON a.id = h.apiary_id
        WHERE h.colony_id = ?1 AND h.deleted_at IS NULL
       UNION ALL
       SELECT 'note', n.id, n.noted_at, NULL, a.name, n.text
         FROM colony_notes n LEFT JOIN apiaries a ON a.id = n.apiary_id
        WHERE n.colony_id = ?1 AND n.deleted_at IS NULL
     ) ORDER BY replace(at, ' ', 'T') DESC`,
    [colonyId],
  );
}

export type NewColony = { label: string; number: number | null; mode: ColonyMode; apiaryId: string };

/** Hive + its first placement, in one local transaction. */
export async function createColony(userId: string, input: NewColony): Promise<string> {
  const colonyId = newId();
  const now = nowIso();
  await db.writeTransaction(async (tx) => {
    await tx.execute(
      `INSERT INTO colonies (id, owner_id, label, number, mode, status, created_at, updated_at,
                             client_updated_at)
       VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
      [colonyId, userId, input.label.trim(), input.number, input.mode, now, now, now],
    );
    await tx.execute(
      `INSERT INTO colony_placements (id, owner_id, colony_id, apiary_id, started_at, created_at,
                                      updated_at, client_updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(), userId, colonyId, input.apiaryId, now, now, now, now],
    );
  });
  return colonyId;
}

export type UpdateColony = {
  label: string;
  number: number | null;
  mode: ColonyMode;
  status: ColonyStatus;
  queenYear: number | null;
  notes: string | null;
};

export async function updateColony(colonyId: string, input: UpdateColony): Promise<void> {
  const now = nowIso();
  await db.execute(
    `UPDATE colonies
        SET label = ?, number = ?, mode = ?, status = ?, queen_year = ?, notes = ?,
            updated_at = ?, client_updated_at = ?
      WHERE id = ? AND deleted_at IS NULL`,
    [
      input.label.trim(),
      input.number,
      input.mode,
      input.status,
      input.queenYear,
      input.notes?.trim() || null,
      now,
      now,
      colonyId,
    ],
  );
}

/** Soft-delete the colony (FrontendArchitect.md §4.2). */
export async function deleteColony(colonyId: string): Promise<void> {
  const now = nowIso();
  await db.execute(
    `UPDATE colonies SET deleted_at = ?, updated_at = ?, client_updated_at = ?
      WHERE id = ? AND deleted_at IS NULL`,
    [now, now, now, colonyId],
  );
}

/**
 * A move = close the open placement + open a new one, in one transaction
 * (FrontendArchitect.md §4.2). The server sorts out moves made offline on two phones.
 */
export async function moveColony(
  userId: string,
  colonyId: string,
  toApiaryId: string,
  movedAt?: string,
): Promise<void> {
  const now = nowIso();
  const effectiveAt = movedAt ?? now;
  await db.writeTransaction(async (tx) => {
    await tx.execute(
      `UPDATE colony_placements SET ended_at = ?, updated_at = ?, client_updated_at = ?
        WHERE colony_id = ? AND ended_at IS NULL AND deleted_at IS NULL`,
      [effectiveAt, now, now, colonyId],
    );
    await tx.execute(
      `INSERT INTO colony_placements (id, owner_id, colony_id, apiary_id, started_at, created_at,
                                      updated_at, client_updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(), userId, colonyId, toApiaryId, effectiveAt, now, now, now],
    );
  });
}

/** Parse optional queen year: '' -> null, 1990..2100 -> number, invalid -> undefined. */
export function parseQueenYear(raw: string): number | null | undefined {
  const value = raw.trim();
  if (!value) return null;
  if (!/^\d{4}$/.test(value)) return undefined;
  const year = Number.parseInt(value, 10);
  if (year < 1990 || year > 2100) return undefined;
  return year;
}

/** Parse the optional hive number field: '' -> null, '12' -> 12, invalid -> undefined. */
export function parseHiveNumber(raw: string): number | null | undefined {
  const value = raw.trim();
  if (!value) return null;
  if (!/^\d{1,6}$/.test(value)) return undefined;
  return Number.parseInt(value, 10);
}

export type Temperament = 'calm' | 'nervous' | 'aggressive';
export const TEMPERAMENTS: readonly Temperament[] = ['calm', 'nervous', 'aggressive'];

export type ColonyStats = {
  queen_seen_at: string | null;
  queen_missing_at: string | null;
  temperament: Temperament | null;
  temperament_at: string | null;
  treatment_at: string | null;
  treatment_product: string | null;
  harvest_at: string | null;
  harvest_amount: string | null;
};

/** The "last time…" facts shown as badges on the hive page. */
export function useColonyStats(colonyId: string) {
  const result = useQuery<ColonyStats>(
    `SELECT
       (SELECT max(replace(noted_at, ' ', 'T')) FROM colony_notes
         WHERE colony_id = ?1 AND queen_seen = 1 AND deleted_at IS NULL) AS queen_seen_at,
       (SELECT max(replace(noted_at, ' ', 'T')) FROM colony_notes
         WHERE colony_id = ?1 AND queen_seen = 0 AND deleted_at IS NULL) AS queen_missing_at,
       (SELECT temperament FROM colony_notes
         WHERE colony_id = ?1 AND temperament IS NOT NULL AND deleted_at IS NULL
         ORDER BY replace(noted_at, ' ', 'T') DESC LIMIT 1) AS temperament,
       (SELECT max(replace(noted_at, ' ', 'T')) FROM colony_notes
         WHERE colony_id = ?1 AND temperament IS NOT NULL AND deleted_at IS NULL) AS temperament_at,
       (SELECT replace(treated_at, ' ', 'T') FROM treatments
         WHERE colony_id = ?1 AND deleted_at IS NULL
         ORDER BY replace(treated_at, ' ', 'T') DESC LIMIT 1) AS treatment_at,
       (SELECT product_name FROM treatments
         WHERE colony_id = ?1 AND deleted_at IS NULL
         ORDER BY replace(treated_at, ' ', 'T') DESC LIMIT 1) AS treatment_product,
       (SELECT replace(harvested_at, ' ', 'T') FROM harvests
         WHERE colony_id = ?1 AND deleted_at IS NULL
         ORDER BY replace(harvested_at, ' ', 'T') DESC LIMIT 1) AS harvest_at,
       (SELECT quantity || ' ' || unit FROM harvests
         WHERE colony_id = ?1 AND deleted_at IS NULL
         ORDER BY replace(harvested_at, ' ', 'T') DESC LIMIT 1) AS harvest_amount`,
    [colonyId],
  );
  return result.data[0] ?? null;
}

export type QuickNote = {
  colonyId: string;
  /** The apiary where the hive stands now (the server requires it on every note). */
  apiaryId: string;
  queenSeen?: boolean;
  temperament?: Temperament;
  text?: string;
};

/** One-tap inspection facts ("matca văzută azi", "albine calme"): a colony_notes row, now. */
export async function addQuickNote(userId: string, note: QuickNote): Promise<string> {
  const id = newId();
  const now = nowIso();
  await db.execute(
    `INSERT INTO colony_notes (id, owner_id, colony_id, apiary_id, noted_at, queen_seen, temperament,
                               text, source, created_at, updated_at, client_updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?, ?, ?)`,
    [
      id,
      userId,
      note.colonyId,
      note.apiaryId,
      now,
      note.queenSeen === undefined ? null : note.queenSeen ? 1 : 0,
      note.temperament ?? null,
      note.text?.trim() || null,
      now,
      now,
      now,
    ],
  );
  return id;
}

/** Whole days between an ISO-ish timestamp and now (0 = today), or null. */
export function daysSince(value: string | null, now: Date = new Date()): number | null {
  if (!value) return null;
  const then = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(then.getTime())) return null;
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.max(0, Math.round((startOf(now) - startOf(then)) / 86_400_000));
}
