// Vision design tokens. Source of truth for colors, spacing and type.
// Brand palette sampled from the official logo files (brand/).

export const colors = {
  bg: '#041125',
  surface: '#0A1C36',
  surfaceHigh: '#10264A',
  border: '#1C3358',
  text: '#F4F7FB',
  textMuted: '#93A3BA',
  textFaint: '#5E7190',

  aqua: '#00F6D0',
  teal: '#00B9B1',
  deepTeal: '#00958B',
  mist: '#DEE4EB',

  onAqua: '#041125',
  danger: '#FF6B6B',
  warning: '#F5B84B',
} as const;

// Availability states (spec §5). Verified facts and AI guesses must never look alike:
// only `verified_current` uses the solid brand aqua.
export const availabilityStyle = {
  verified_current: { color: colors.aqua, solid: true },
  customer_reported: { color: colors.teal, solid: false },
  catalog_listed: { color: colors.mist, solid: false },
  ai_likely: { color: colors.warning, solid: false },
  stale: { color: colors.textFaint, solid: false },
  unavailable: { color: colors.danger, solid: false },
} as const;

export type AvailabilityStatus = keyof typeof availabilityStyle;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;

// Brand type (brand/type/fonts): Poppins for voice, Inter for reading.
// Loaded in app/_layout.tsx. No fontWeight here: on Android a weight on a custom
// family can silently fall back to the system font.
export const fonts = {
  heavy: 'Poppins-ExtraBold',
  bold: 'Poppins-Bold',
  semi: 'Poppins-SemiBold',
  body: 'Inter',
} as const;

export const type = {
  display: { fontFamily: fonts.heavy, fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fonts.semi, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 18 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  // Business side uses larger type (spec §6: readable for low-tech users).
  bigAction: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26 },
};
