/**
 * Soul AI design tokens — dark and light.
 *
 * Visual language: soft lime glow, pill controls, "fact" cards. Dark is the signature look;
 * light keeps the same identity on a warm off-white base.
 *
 * The active palette is chosen ONCE at app start (saved preference, else the phone's setting),
 * so every StyleSheet built from `Palette` is themed without per-screen changes.
 * Changing the theme reloads the app (see `utils/appearance.ts`).
 *
 * Use `Palette`, `Radius`, `Space` and `TextStyles` for all new UI — avoid hard-coded hex values.
 *  - `Palette.accent`   → lime FILL (buttons, selected chips). Text on it uses `accentInk`.
 *  - `Palette.accentFg` → lime used as TEXT / ICON colour on the page background.
 *  - `fgA(alpha)`       → translucent overlay of the foreground colour (borders, subtle panels).
 */
import * as SecureStore from "expo-secure-store";
import { Appearance } from "react-native";

export type ThemeMode = "system" | "light" | "dark";
export const APPEARANCE_KEY = "appearance_mode";

function readSavedMode(): ThemeMode {
  try {
    const v = SecureStore.getItem(APPEARANCE_KEY);
    if (v === "light" || v === "dark" || v === "system") return v;
  } catch {}
  return "system";
}

/** The user's choice ("system" by default). */
export const themeMode: ThemeMode = readSavedMode();
/** Whether the dark palette is active for this app session. */
export const isDark: boolean =
  themeMode === "dark" || (themeMode === "system" && Appearance.getColorScheme() !== "light");

const DarkPalette = {
  // Base
  black: "#000000", // page background
  surface: "#111111", // cards on the base
  surfaceRaised: "#1A1A1A", // inputs, nested cards
  surfaceTabBar: "rgba(24,24,24,0.96)",
  border: "rgba(255,255,255,0.08)",
  borderStrong: "rgba(255,255,255,0.14)",

  // Light "fact" cards
  mist: "#F5F5F8",
  white: "#FFFFFF",
  ink: "#0A0A0A", // text on light surfaces
  inkMuted: "#55555C", // secondary text on light surfaces

  // Text on the page
  text: "#FFFFFF",
  textSoft: "#E6E6EA",
  textMuted: "#A3A3A8",
  textSubtle: "#8E8E94",

  // Accent (lime)
  accent: "#DBEF90", // fill
  accentFg: "#DBEF90", // text / icon on the page
  accentSoft: "#CFE38A",
  accentMid: "#8FB02E",
  accentDeep: "#243100",
  accentDeeper: "#1A2300",
  accentInk: "#0E1300", // text on lime surfaces
  accentText: "#3F5409", // accent-coloured text on light surfaces

  // Status
  sos: "#FF9A90",
  sosText: "#FFB3AB",
  sosBg: "rgba(255,107,94,0.14)",
  sosBorder: "rgba(255,138,128,0.3)",
  danger: "#FF6B5E",
  success: "#8FB02E",
};

const LightPalette: typeof DarkPalette = {
  black: "#F5F5F0", // warm off-white page background
  surface: "#FFFFFF",
  surfaceRaised: "#EFEFE9",
  surfaceTabBar: "rgba(255,255,255,0.96)",
  border: "rgba(10,10,10,0.07)",
  borderStrong: "rgba(10,10,10,0.13)",

  mist: "#EAF1D3", // fact cards get a pale-lime tint so they stand apart from white cards
  white: "#FFFFFF",
  ink: "#0A0A0A",
  inkMuted: "#55555C",

  text: "#111113",
  textSoft: "#2B2B30",
  textMuted: "#5E5E66",
  textSubtle: "#86868E",

  accent: "#D3EA7C",
  accentFg: "#4A6410", // deep olive — readable lime-family text on light backgrounds
  accentSoft: "#5C7A12",
  accentMid: "#8FB02E",
  accentDeep: "#243100",
  accentDeeper: "#1A2300",
  accentInk: "#0E1300",
  accentText: "#3F5409",

  sos: "#D6453A",
  sosText: "#B3261E",
  sosBg: "rgba(214,69,58,0.10)",
  sosBorder: "rgba(214,69,58,0.28)",
  danger: "#D6453A",
  success: "#5C7A12",
};

export const Palette = isDark ? DarkPalette : LightPalette;

/** Translucent lime tint for subtle backgrounds/borders (stronger olive tint on light). */
export function accentA(alpha: number): string {
  return isDark ? `rgba(219,239,144,${alpha})` : `rgba(92,122,18,${Math.min(1, Math.round(alpha * 1.2 * 1000) / 1000)})`;
}

/** Translucent foreground overlay: white on dark, near-black on light. */
export function fgA(alpha: number): string {
  return isDark ? `rgba(255,255,255,${alpha})` : `rgba(10,10,10,${Math.round(alpha * 0.8 * 1000) / 1000})`;
}

type GradientSet = {
  accent: readonly [string, string];
  accentCard: readonly [string, string, string];
  accentHero: readonly [string, string, string];
  session: readonly [string, string, string];
};

const DarkGradients: GradientSet = {
  accent: ["#243100", "#DBEF90"] as const,
  accentCard: ["#243100", "#1A2300", "#0E1300"] as const,
  accentHero: ["#1A2300", "#0B0F00", "#000000"] as const,
  session: ["#243100", "#3F5409", "#6F8C1D"] as const,
};

const LightGradients: GradientSet = {
  accent: ["#C3DD6A", "#E9F4C2"] as const,
  accentCard: ["#EDF6CC", "#E2EFB3", "#D6E89A"] as const,
  accentHero: ["#E4F0BD", "#F0F4E2", "#F5F5F0"] as const,
  // The session card stays deep green in both themes — a strong, high-contrast element.
  session: ["#243100", "#3F5409", "#6F8C1D"] as const,
};

export const Gradients = isDark ? DarkGradients : LightGradients;

export const Radius = {
  sm: 12,
  md: 20,
  lg: 28,
  xl: 32,
  pill: 999,
} as const;

export const Space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  screen: 20, // horizontal screen gutter
} as const;

export const FontFamily = {
  light: "Urbanist_300Light",
  regular: "Urbanist_400Regular",
  medium: "Urbanist_500Medium",
  semibold: "Urbanist_600SemiBold",
  bold: "Urbanist_700Bold",
} as const;

/** Type scale (phone). Guide: H1 46 (desktop) → 34 on phones, H2 22, body 16 / 14. */
export const TextStyles = {
  display: { fontFamily: FontFamily.regular, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  title: { fontFamily: FontFamily.regular, fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  h2: { fontFamily: FontFamily.medium, fontSize: 22, lineHeight: 28 },
  heading: { fontFamily: FontFamily.semibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: FontFamily.regular, fontSize: 16, lineHeight: 22 },
  bodySmall: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: FontFamily.semibold, fontSize: 14, lineHeight: 18 },
  caption: { fontFamily: FontFamily.medium, fontSize: 13, lineHeight: 18 },
  micro: { fontFamily: FontFamily.medium, fontSize: 12, lineHeight: 16 },
} as const;

/**
 * Legacy colour map — kept so older screens keep compiling while they are migrated.
 * Values are remapped onto the new palette.
 */
export const Colors = {
  light: {
    text: Palette.text,
    background: Palette.black,
    tint: Palette.accent,
    icon: Palette.textMuted,
    tabIconDefault: Palette.textMuted,
    tabIconSelected: Palette.accent,
  },
  dark: {
    text: Palette.text,
    background: Palette.black,
    tint: Palette.accent,
    icon: Palette.textMuted,
    tabIconDefault: Palette.textMuted,
    tabIconSelected: Palette.accent,
  },
  gradient: {
    start: Palette.accentDeep,
    end: Palette.accentMid,
  },
  therapy: {
    orange: Palette.accent,
    blue: Palette.accentMid,
    purple: Palette.textSoft,
  },
  brand: {
    dotGreen: Palette.accent,
    inputBackground: Palette.surfaceRaised,
    cardBackground: Palette.surface,
  },
};

export const Fonts = {
  sans: FontFamily.regular,
  serif: FontFamily.regular,
  rounded: FontFamily.regular,
  mono: "monospace",
};
