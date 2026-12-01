import { Palette, Radius, isDark } from "@/constants/theme";
import React, { useEffect, useId, useState } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from "react-native-svg";

export type GlowTone = "lime" | "grey";

const STOPS: Record<GlowTone, { base: [string, string, string, string]; blob: string }> = {
  lime: { base: ["#DBEF90", "#8FB02E", "#3A4C08", "#182000"], blob: "#F1FAC9" },
  grey: { base: ["#E8E8EC", "#9C9CA3", "#3A3A3F", "#161616"], blob: "#FFFFFF" },
};

/**
 * A rounded tile lit from below by a soft glow — the signature surface of the design.
 * Lime = active / recommended, grey = everything else.
 */
export function GlowTile({
  tone = "lime",
  radius = Radius.lg,
  style,
  children,
}: {
  tone?: GlowTone;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const id = useId().replace(/:/g, "");
  const s = STOPS[tone];
  const [size, setSize] = useState({ w: 0, h: 0 });
  return (
    <View
      style={[{ borderRadius: radius, overflow: "hidden" }, style]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width !== size.w || height !== size.h) setSize({ w: width, h: height });
      }}
    >
      {size.w > 0 && (
        <Svg
          style={StyleSheet.absoluteFill}
          width={size.w}
          height={size.h}
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
        >
          <Defs>
            <RadialGradient id={`base${id}`} cx="50%" cy="100%" rx="75%" ry="95%">
              <Stop offset="0" stopColor={s.base[0]} />
              <Stop offset="0.34" stopColor={s.base[1]} />
              <Stop offset="0.64" stopColor={s.base[2]} />
              <Stop offset="1" stopColor={s.base[3]} />
            </RadialGradient>
            <RadialGradient id={`blob${id}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={s.blob} stopOpacity="0.85" />
              <Stop offset="1" stopColor={s.blob} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#base${id})`} />
          <Ellipse cx="50" cy="38" rx="34" ry="26" fill={`url(#blob${id})`} />
        </Svg>
      )}
      {children}
    </View>
  );
}

/** A soft round glow (no hard edges). Use behind headers or as the AI "presence" orb. */
export function GlowOrb({
  size,
  intensity = 1,
  pulse = false,
  style,
  colors = ["#F1FAC9", "#DBEF90", "#8FB02E"],
}: {
  size: number;
  intensity?: number;
  pulse?: boolean;
  style?: StyleProp<ViewStyle>;
  colors?: [string, string, string];
}) {
  const id = useId().replace(/:/g, "");
  const scale = useSharedValue(1);

  useEffect(() => {
    if (pulse) {
      scale.value = withRepeat(
        withTiming(1.08, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      );
    }
  }, [pulse, scale]);

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ width: size, height: size, opacity: intensity }, animated, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`orb${id}`} cx="50%" cy="55%" r="50%">
            <Stop offset="0" stopColor={colors[0]} stopOpacity="1" />
            <Stop offset="0.3" stopColor={colors[1]} stopOpacity="0.95" />
            <Stop offset="0.62" stopColor={colors[2]} stopOpacity="0.6" />
            <Stop offset="1" stopColor={isDark ? Palette.accentDeep : Palette.black} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#orb${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Faint lime light at the top of a screen. Place as the first child of a screen. */
export function TopGlow({ height = 320 }: { height?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`top${id}`} cx="50%" cy="0%" rx="70%" ry="80%">
            <Stop offset="0" stopColor={isDark ? "#8FB02E" : "#C9E26F"} stopOpacity={isDark ? 0.42 : 0.38} />
            <Stop offset="0.55" stopColor={isDark ? "#243100" : "#E3EFB8"} stopOpacity={isDark ? 0.22 : 0.25} />
            <Stop offset="1" stopColor={Palette.black} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#top${id})`} />
      </Svg>
    </View>
  );
}
