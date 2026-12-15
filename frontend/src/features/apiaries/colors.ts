import { useMemo } from 'react';

import { type ApiaryRow, useApiaries } from './apiaries';

/** Distinct, sun-readable colours, one per apiary. */
export const APIARY_PALETTE = [
  '#F59E0B', // amber
  '#2563EB', // blue
  '#16A34A', // green
  '#DB2777', // pink
  '#7C3AED', // violet
  '#0891B2', // cyan
  '#92400E', // brown
  '#65A30D', // lime
] as const;

/**
 * Colour by creation order, so an apiary keeps its colour when new ones are added
 * (sorting by name would shift everyone's colour).
 */
export function apiaryColors(apiaries: Pick<ApiaryRow, 'id' | 'created_at'>[]): Record<string, string> {
  const ordered = [...apiaries].sort(
    (a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id),
  );
  return Object.fromEntries(ordered.map((a, i) => [a.id, APIARY_PALETTE[i % APIARY_PALETTE.length] as string]));
}

export function useApiaryColors(): Record<string, string> {
  const { data } = useApiaries();
  return useMemo(() => apiaryColors(data), [data]);
}
