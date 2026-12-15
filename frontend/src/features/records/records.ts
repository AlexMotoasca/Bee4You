import { useQuery } from '@powersync/react-native';

import { db } from '@/db/powersync';
import { newId, nowIso } from '@/lib/ids';

/** Units the server accepts (backend `Unit`). */
export type Unit = 'ml' | 'l' | 'g' | 'kg' | 'pcs' | 'strips' | 'frames';
export const TREATMENT_UNITS: readonly Unit[] = ['ml', 'g', 'strips', 'pcs'];
export const HARVEST_UNITS: readonly Unit[] = ['kg', 'l', 'frames'];

/** Common Romanian varroa treatments, shown as one-tap chips before any history exists. */
export const DEFAULT_PRODUCTS = ['Acid oxalic', 'Apivar', 'Varachet', 'Acid formic'];

/**
 * "5", "2,5", " 12.75 " -> "5" / "2.5" / "12.75" (text: amounts are TEXT locally and Decimal
 * on the server). Null when empty, not a number, <= 0, or too big.
 */
export function parseAmount(raw: string): string | null {
  const value = Number(raw.trim().replace(',', '.'));
  if (!Number.isFinite(value) || value <= 0 || value > 1_000_000) return null;
  return String(Math.round(value * 10_000) / 10_000);
}

/** Products used before (newest first), so repeating a treatment is one tap. */
export function useRecentProducts(limit = 6) {
  const { data } = useQuery<{ product_name: string }>(
    `SELECT product_name FROM treatments
      WHERE deleted_at IS NULL AND product_name IS NOT NULL
      GROUP BY product_name COLLATE NOCASE
      ORDER BY max(replace(treated_at, ' ', 'T')) DESC
      LIMIT ?`,
    [limit],
  );
  return data.map((r) => r.product_name);
}

/** The unit last used with a product, to prefill the form. */
export function useLastUnitFor(product: string) {
  const { data } = useQuery<{ unit: Unit; amount: string }>(
    `SELECT unit, amount FROM treatments
      WHERE deleted_at IS NULL AND product_name = ? COLLATE NOCASE
      ORDER BY replace(treated_at, ' ', 'T') DESC LIMIT 1`,
    [product.trim()],
  );
  return data[0] ?? null;
}

export type NewTreatment = {
  colonyId: string;
  apiaryId: string;
  product: string;
  amount: string;
  unit: Unit;
};

/** Writes locally; the upload connector sends it to the server when online. */
export async function addTreatment(userId: string, input: NewTreatment): Promise<string> {
  const id = newId();
  const now = nowIso();
  await db.execute(
    `INSERT INTO treatments (id, owner_id, colony_id, apiary_id, product_name, amount, unit, treated_at,
                             source, created_at, updated_at, client_updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?, ?, ?)`,
    [id, userId, input.colonyId, input.apiaryId, input.product.trim(), input.amount, input.unit, now, now, now, now],
  );
  return id;
}

export type NewHarvest = { colonyId: string; apiaryId: string; quantity: string; unit: Unit };

export async function addHarvest(userId: string, input: NewHarvest): Promise<string> {
  const id = newId();
  const now = nowIso();
  await db.execute(
    `INSERT INTO harvests (id, owner_id, apiary_id, colony_id, quantity, unit, harvested_at,
                           source, created_at, updated_at, client_updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'manual', ?, ?, ?)`,
    [id, userId, input.apiaryId, input.colonyId, input.quantity, input.unit, now, now, now, now],
  );
  return id;
}
