/**
 * VanLily design tokens.
 * Warm, earthy palette shared by every screen. Import these instead of
 * hard-coding hex values so the whole app stays visually consistent.
 */

export const Colors = {
  // Surfaces
  background: "#F6F0E6",
  surface: "#FFFFFF",
  surfaceAlt: "#FBF8F3",
  surfaceTint: "#F4F6EF",

  // Lines
  border: "#E8D9C5",
  borderSoft: "#F0E8DD",

  // Text
  ink: "#493B32",
  muted: "#79695B",
  faint: "#A99B8C",

  // Brand (sage)
  primary: "#74836A",
  primaryDark: "#5C6B52",
  primarySoft: "#EEF1E9",
  primaryTint: "#F3F6EF",

  // Accent (amber)
  accent: "#C18A35",
  accentSoft: "#F8F0E2",

  // Danger (terracotta)
  danger: "#A64B43",
  dangerSoft: "#F8EAE7",

  // Peach highlight
  peach: "#D9A36A",

  // On-dark text
  onDark: "#F3EDE4",
  onDarkMuted: "#D9CDBD",
};

export const Radius = {
  xs: 8,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  screen: 20,
};

export const Typography = {
  display: { fontSize: 26, fontWeight: "700", color: Colors.ink },
  title: { fontSize: 20, fontWeight: "700", color: Colors.ink },
  heading: { fontSize: 17, fontWeight: "700", color: Colors.ink },
  body: { fontSize: 14, color: Colors.ink },
  bodyStrong: { fontSize: 14, fontWeight: "600", color: Colors.ink },
  caption: { fontSize: 12, color: Colors.muted },
  tiny: { fontSize: 11, color: Colors.muted },
};

/** Soft warm shadow used on elevated cards. */
export const Shadows = {
  card: {
    shadowColor: "#493B32",
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  raised: {
    shadowColor: "#493B32",
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
};

/** Standard page padding for scroll screens. */
export const ScreenPadding = {
  paddingHorizontal: Spacing.screen,
};
