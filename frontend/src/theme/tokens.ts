import { Platform } from 'react-native';

/**
 * Modern warm-honey & charcoal design tokens.
 * Field rules: high contrast for direct sunlight, touch targets >= 56 dp, crisp readability.
 */
export const colors = {
  background: '#FAF8F4',
  surface: '#FFFFFF',
  surfaceMuted: '#F2EFE9',
  border: '#E7E2D8',
  borderStrong: '#D5CEC0',
  text: '#171614',
  textMuted: '#6B655B',
  primary: '#F59E0B', // modern amber honey
  primaryPressed: '#D97706',
  primarySoft: '#FEF3C7',
  onPrimary: '#171614', // dark ink on amber keeps high contrast outdoors
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  onDanger: '#FFFFFF',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 } as const;

export const font = {
  xs: 13,
  small: 15,
  body: 17,
  large: 20,
  title: 26,
  huge: 32,
} as const;

/** Minimum touch target for gloved hands. */
export const touch = { min: 56 } as const;

/** Subtle elevation for cards and primary buttons. */
export const shadow = Platform.select({
  ios: {
    shadowColor: '#171614',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  android: {
    elevation: 2,
  },
  default: {},
});
