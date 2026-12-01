import { FontFamily, Gradients, Palette, Radius, Space, TextStyles, accentA, isDark } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";

/* ------------------------------------------------------------------ Text */

type TextVariant = keyof typeof TextStyles;

export function SText({
  variant = "body",
  color = Palette.text,
  style,
  ...props
}: TextProps & { variant?: TextVariant; color?: string }) {
  return <Text {...props} style={[TextStyles[variant], { color }, style]} />;
}

/* ------------------------------------------------------------------ Card */

export type CardTone = "dark" | "light" | "accent";

export function Card({
  tone = "dark",
  style,
  children,
  padding = Space.lg,
}: {
  tone?: CardTone;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  padding?: number;
}) {
  if (tone === "accent") {
    return (
      <View style={[styles.cardBase, styles.cardAccentBorder, { padding }, style]}>
        <LinearGradient
          colors={Gradients.accentCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {children}
      </View>
    );
  }
  return (
    <View
      style={[
        styles.cardBase,
        tone === "dark" ? styles.cardDark : styles.cardLight,
        { padding },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/* ------------------------------------------------------------------ Buttons */

export type ButtonVariant = "primary" | "light" | "ghost" | "dark" | "danger";

const BUTTON_COLORS: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: Palette.accent, fg: Palette.ink },
  light: isDark ? { bg: Palette.mist, fg: Palette.ink } : { bg: Palette.ink, fg: Palette.white },
  ghost: { bg: Palette.surface, fg: Palette.text, border: Palette.borderStrong },
  dark: { bg: Palette.ink, fg: Palette.white },
  danger: { bg: Palette.sosBg, fg: Palette.sos, border: Palette.sosBorder },
};

export function PillButton({
  title,
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  loading,
  disabled,
  style,
  textStyle,
  fullWidth,
  onPress,
  ...props
}: Omit<PressableProps, "style"> & {
  title: string;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  icon?: keyof typeof Feather.glyphMap;
  iconRight?: keyof typeof Feather.glyphMap;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  const c = BUTTON_COLORS[variant];
  const height = size === "sm" ? 40 : size === "lg" ? 56 : 48;
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={isDisabled}
      onPress={(e) => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
      style={({ pressed }) => [
        styles.pill,
        {
          height,
          paddingHorizontal: size === "sm" ? 16 : 22,
          backgroundColor: c.bg,
          borderColor: c.border ?? c.bg,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? "stretch" : "auto",
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={c.fg} />
      ) : (
        <>
          {icon && <Feather name={icon} size={18} color={c.fg} />}
          <Text
            style={[
              styles.pillText,
              { color: c.fg, fontSize: size === "sm" ? 14 : 16 },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {iconRight && <Feather name={iconRight} size={18} color={c.fg} />}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  variant = "ghost",
  size = 44,
  accessibilityLabel,
  style,
  children,
}: {
  icon?: keyof typeof Feather.glyphMap;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: number;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const c = BUTTON_COLORS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: c.bg,
          borderWidth: 1,
          borderColor: c.border ?? c.bg,
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {children ?? (icon ? <Feather name={icon} size={size * 0.42} color={c.fg} /> : null)}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Chip */

export function Chip({
  label,
  selected,
  onPress,
  style,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.chipOn : styles.chipOff,
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      <Text style={[styles.chipText, { color: selected ? Palette.ink : Palette.textSoft }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Segmented */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.segmentItem, on && { backgroundColor: Palette.mist }]}
          >
            <Text style={[styles.segmentText, { color: on ? Palette.ink : Palette.textMuted }]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ Section header */

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <SText variant="h2">{title}</SText>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button">
          <SText variant="label" color={Palette.accentFg}>
            {actionLabel}
          </SText>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ SOS */

export function SosPill({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Get help now"
      onPress={onPress}
      style={({ pressed }) => [styles.sos, pressed && { opacity: 0.85 }]}
    >
      <Feather name="shield" size={15} color={Palette.sos} />
      <Text style={styles.sosText}>SOS</Text>
    </Pressable>
  );
}

export function CrisisBanner({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.crisis, pressed && { opacity: 0.85 }]}
    >
      <Feather name="shield" size={18} color={Palette.sosText} />
      <Text style={styles.crisisText}>
        In crisis or unsafe right now?{" "}
        <Text style={{ color: Palette.white, fontFamily: FontFamily.semibold }}>
          Get immediate help
        </Text>
      </Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Styles */

const styles = StyleSheet.create({
  cardBase: {
    borderRadius: Radius.lg,
    overflow: "hidden",
  },
  cardDark: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  cardLight: {
    backgroundColor: Palette.mist,
  },
  cardAccentBorder: {
    borderWidth: 1,
    borderColor: accentA(0.16),
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  pillText: {
    fontFamily: FontFamily.semibold,
  },
  chip: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipOn: {
    backgroundColor: Palette.accent,
    borderColor: Palette.accent,
  },
  chipOff: {
    backgroundColor: Palette.surface,
    borderColor: Palette.borderStrong,
  },
  chipText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
  },
  segment: {
    flexDirection: "row",
    gap: 4,
    padding: 4,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  segmentItem: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  sos: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: Palette.sosBg,
    borderWidth: 1,
    borderColor: Palette.sosBorder,
  },
  sosText: {
    fontFamily: FontFamily.semibold,
    fontSize: 14,
    color: Palette.sos,
  },
  crisis: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255,107,94,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,138,128,0.24)",
  },
  crisisText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 19,
    color: Palette.sosText,
  },
});
