export const Colors = {
  background: "#F6F0E6",
  surface: "#FFFFFF",
  surfaceAlt: "#FBF8F3",
  surfaceTint: "#F4F6EF",

  border: "#E8D9C5",
  borderSoft: "#F0E8DD",

  ink: "#493B32",
  muted: "#79695B",
  faint: "#A99B8C",

  primary: "#74836A",
  primaryDark: "#5C6B52",
  primarySoft: "#EEF1E9",
  primaryTint: "#F3F6EF",

  accent: "#C18A35",
  accentSoft: "#F8F0E2",

  danger: "#A64B43",
  dangerSoft: "#F8EAE7",

  peach: "#D9A36A",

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

export const Typography = {
  display: { fontSize: 26, fontWeight: "700", color: Colors.ink },
  title: { fontSize: 20, fontWeight: "700", color: Colors.ink },
  heading: { fontSize: 17, fontWeight: "700", color: Colors.ink },
  body: { fontSize: 14, color: Colors.ink },
  bodyStrong: { fontSize: 14, fontWeight: "600", color: Colors.ink },
  caption: { fontSize: 12, color: Colors.muted },
  tiny: { fontSize: 11, color: Colors.muted },
};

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
