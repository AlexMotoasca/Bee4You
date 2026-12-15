// jest.mock calls are hoisted above these imports by babel-jest.
import { daysSince } from '@/features/colonies/colonies';
import { ago } from '@/features/colonies/when';
import { ro } from '@/i18n/ro';

jest.mock('@powersync/react-native', () => ({ useQuery: jest.fn() }));
jest.mock('@/db/powersync', () => ({ db: {} }));

const now = new Date(2026, 11, 15, 18, 0, 0);

describe('daysSince', () => {
  it('counts calendar days, not 24h blocks', () => {
    expect(daysSince(new Date(2026, 11, 15, 1, 0).toISOString(), now)).toBe(0);
    expect(daysSince(new Date(2026, 11, 14, 23, 0).toISOString(), now)).toBe(1);
    expect(daysSince(new Date(2026, 11, 10, 12, 0).toISOString(), now)).toBe(5);
  });
  it('accepts the synced "date time" form and nulls', () => {
    expect(daysSince('2026-12-13 10:00:00.000Z', now)).toBe(2);
    expect(daysSince(null, now)).toBeNull();
    expect(daysSince('not a date', now)).toBeNull();
  });
});

describe('ago (Romanian)', () => {
  it('says azi / ieri / acum N zile', () => {
    expect(ago(new Date(2026, 11, 15, 9).toISOString(), ro, now)).toBe('azi');
    expect(ago(new Date(2026, 11, 14, 9).toISOString(), ro, now)).toBe('ieri');
    expect(ago(new Date(2026, 11, 12, 9).toISOString(), ro, now)).toBe('acum 3 zile');
    expect(ago(null, ro, now)).toBeNull();
  });
});

describe('parseAmount', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { parseAmount } = require('@/features/records/records') as typeof import('@/features/records/records');
  it('accepts Romanian decimal commas and trims', () => {
    expect(parseAmount(' 2,5 ')).toBe('2.5');
    expect(parseAmount('18')).toBe('18');
  });
  it('rejects empty, zero, negative and junk', () => {
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('0')).toBeNull();
    expect(parseAmount('-3')).toBeNull();
    expect(parseAmount('cinci')).toBeNull();
  });
});

describe('harvestState', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { harvestState } = require('@/features/colonies/when') as typeof import('@/features/colonies/when');
  const july = new Date(2026, 6, 20, 12);
  it('marks a hive harvested today, any month', () => {
    expect(harvestState(new Date(2026, 11, 15, 8).toISOString(), 'active', now)).toBe('today');
  });
  it('suggests harvesting in season after two weeks or never', () => {
    expect(harvestState(new Date(2026, 6, 1).toISOString(), 'active', july)).toBe('due');
    expect(harvestState(null, 'active', july)).toBe('due');
    expect(harvestState(new Date(2026, 6, 15).toISOString(), 'active', july)).toBeNull();
  });
  it('stays quiet off-season and for dead hives', () => {
    expect(harvestState(null, 'active', now)).toBeNull();
    expect(harvestState(null, 'dead', july)).toBeNull();
  });
});

describe('apiaryColors', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { apiaryColors, APIARY_PALETTE } = require('@/features/apiaries/colors') as typeof import('@/features/apiaries/colors');
  it('keeps colours stable by creation order', () => {
    const a = { id: 'a', created_at: '2026-01-01T00:00:00Z' };
    const b = { id: 'b', created_at: '2026-02-01T00:00:00Z' };
    const before = apiaryColors([b, a]);
    const after = apiaryColors([{ id: 'c', created_at: '2026-03-01T00:00:00Z' }, b, a]);
    expect(before.a).toBe(APIARY_PALETTE[0]);
    expect(after.a).toBe(before.a);
    expect(after.b).toBe(before.b);
    expect(after.c).toBe(APIARY_PALETTE[2]);
  });
});
