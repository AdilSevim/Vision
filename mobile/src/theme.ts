// Vision design tokens. Source of truth for colors, spacing and type.
// White Android direction: docs/VISION_UI_DIRECTION.md and vision-tema.json (Codex C7/C8/C10).
// Neutral black carries text and the main action; the awning orange stays in the brand mark
// and in a few markers (camera frame, focus). No blue, no cyan.

export const colors = {
  bg: '#FFFFFF',
  surface: '#F5F5F5', // inputs, camera frame, image placeholders
  surfaceHigh: '#FFFFFF', // bordered cards and secondary buttons
  border: '#E6E6E6', // passive dividers
  controlBorder: '#858585', // borders that mark something tappable (3.69:1)
  text: '#171717',
  textMuted: '#545454',
  textFaint: '#6B6B6B', // placeholders and meta (5.3:1)

  primary: '#171717',
  onPrimary: '#FFFFFF',
  accent: '#FF8A38', // brand awning orange: markers only, never body text
  accentInk: '#A64219', // orange that is safe as text on white (6.15:1)

  danger: '#9C342E',
  dangerFill: '#A5342B', // end-call button
  success: '#314B37',
  successFill: '#EAEFEA',
} as const;

// Availability states (spec §5). Verified facts and AI guesses must never look alike:
// only `verified_current` is filled (with a check), only `ai_likely` is dashed.
export const availabilityStyle = {
  verified_current: { fg: colors.success, bg: colors.successFill, border: colors.successFill, dashed: false },
  customer_reported: { fg: '#555555', bg: 'transparent', border: colors.controlBorder, dashed: false },
  catalog_listed: { fg: '#5A5A5A', bg: 'transparent', border: colors.border, dashed: false },
  ai_likely: { fg: '#575757', bg: 'transparent', border: '#575757', dashed: true },
  stale: { fg: '#696969', bg: 'transparent', border: colors.border, dashed: false },
  unavailable: { fg: colors.danger, bg: 'transparent', border: colors.danger, dashed: false },
} as const;

export type AvailabilityStatus = keyof typeof availabilityStyle;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 22, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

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
  display: { fontFamily: fonts.semi, fontSize: 32, lineHeight: 38, letterSpacing: -0.9 },
  title: { fontFamily: fonts.semi, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fonts.semi, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 18 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  // Business side uses larger type (spec §6: readable for low-tech users).
  bigAction: { fontFamily: fonts.semi, fontSize: 19, lineHeight: 25 },
};

/** Minimum touch target (Android guidance). */
export const touch = 48;
