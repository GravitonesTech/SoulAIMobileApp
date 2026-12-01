/**
 * Living artwork for Home cards. Each piece hints at what the card does and moves gently,
 * so the screen feels alive without being busy. Respects the system "Reduce Motion" setting.
 */
import { Palette, isDark } from "@/constants/theme";
import React, { useEffect } from "react";
import { StyleProp, Text, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from "react-native-svg";

function useLoop(duration: number, delay = 0, from = 0, to = 1) {
  const reduced = useReducedMotion();
  const v = useSharedValue(reduced ? (from + to) / 2 : from);
  useEffect(() => {
    if (reduced) return;
    v.value = withDelay(
      delay,
      withRepeat(
        withTiming(to, { duration, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }),
        -1,
        true,
      ),
    );
  }, [reduced, v, duration, delay, to]);
  return v;
}

/* ------------------------------------------------------------- Breathing */

/** Concentric rings that expand and settle at a calm ~4s breathing pace. */
export function BreathRings({ size = 120, color = Palette.accentInk, style }: { size?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const t = useLoop(4000);
  const outer = useAnimatedStyle(() => ({ transform: [{ scale: 0.78 + t.value * 0.22 }], opacity: 0.18 + t.value * 0.12 }));
  const mid = useAnimatedStyle(() => ({ transform: [{ scale: 0.72 + t.value * 0.28 }], opacity: 0.3 + t.value * 0.15 }));
  const core = useAnimatedStyle(() => ({ transform: [{ scale: 0.82 + t.value * 0.18 }] }));
  const ring = (k: number) => ({
    position: "absolute" as const,
    width: size * k,
    height: size * k,
    borderRadius: (size * k) / 2,
    borderWidth: 1.5,
    borderColor: color,
  });
  return (
    <View pointerEvents="none" style={[{ width: size, height: size, alignItems: "center", justifyContent: "center" }, style]}>
      <Animated.View style={[ring(1), outer]} />
      <Animated.View style={[ring(0.72), mid]} />
      <Animated.View
        style={[
          { width: size * 0.42, height: size * 0.42, borderRadius: size * 0.21, backgroundColor: color, opacity: 0.85 },
          core,
        ]}
      />
    </View>
  );
}

/* ------------------------------------------------------------- Sound */

const BAR_HEIGHTS = [0.35, 0.6, 0.9, 0.55, 1, 0.7, 0.45, 0.8, 0.5, 0.3];

function Bar({ h, i, max, color }: { h: number; i: number; max: number; color: string }) {
  const t = useLoop(900 + (i % 4) * 220, i * 90);
  const s = useAnimatedStyle(() => ({ height: max * (0.35 + h * 0.65 * (0.55 + t.value * 0.45)) }));
  return <Animated.View style={[{ width: 5, borderRadius: 3, backgroundColor: color }, s]} />;
}

/** A soft, gently moving sound wave. */
export function SoundWave({ height = 64, color = Palette.ink, style }: { height?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[{ height, flexDirection: "row", alignItems: "center", gap: 5 }, style]}>
      {BAR_HEIGHTS.map((h, i) => (
        <Bar key={i} h={h} i={i} max={height} color={color} />
      ))}
    </View>
  );
}

/* ------------------------------------------------------------- AI companion */

/** The AI "presence": a glowing orb with the sparkle mark and two floating chat bubbles. */
export function CompanionArt({ size = 170, style }: { size?: number; style?: StyleProp<ViewStyle> }) {
  const float = useLoop(3000);
  const pulse = useLoop(3200, 400);
  const orb = useAnimatedStyle(() => ({ transform: [{ scale: 0.94 + pulse.value * 0.08 }] }));
  const bubbleA = useAnimatedStyle(() => ({ transform: [{ translateY: -float.value * 6 }] }));
  const bubbleB = useAnimatedStyle(() => ({ transform: [{ translateY: float.value * 5 }] }));
  const s = size;
  return (
    <View pointerEvents="none" style={[{ width: s, height: s }, style]}>
      <Animated.View style={[{ position: "absolute", inset: 0 }, orb]}>
        <Svg width={s} height={s} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="co" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#F1FAC9" />
              <Stop offset="0.32" stopColor={Palette.accent} />
              <Stop offset="0.62" stopColor={Palette.accentMid} stopOpacity={0.55} />
              <Stop offset="1" stopColor={isDark ? Palette.accentDeep : Palette.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#co)" />
          <Circle cx="50" cy="50" r="15" fill={Palette.accentInk} opacity={0.9} />
          <Path d="M50 40c.5 4.6 4.4 8.5 9 9-4.6.5-8.5 4.4-9 9-.5-4.6-4.4-8.5-9-9 4.6-.5 8.5-4.4 9-9z" fill={Palette.accent} />
        </Svg>
      </Animated.View>
      {/* user bubble */}
      <Animated.View
        style={[
          { position: "absolute", left: s * 0.02, top: s * 0.2, paddingHorizontal: 10, height: 22, borderRadius: 11, backgroundColor: "rgba(255,255,255,0.92)", flexDirection: "row", alignItems: "center", gap: 4 },
          bubbleA,
        ]}
      >
        <View style={{ width: 22, height: 4, borderRadius: 2, backgroundColor: Palette.ink, opacity: 0.55 }} />
        <View style={{ width: 10, height: 4, borderRadius: 2, backgroundColor: Palette.ink, opacity: 0.3 }} />
      </Animated.View>
      {/* AI typing bubble */}
      <Animated.View
        style={[
          { position: "absolute", right: s * 0.1, bottom: s * 0.14, paddingHorizontal: 10, height: 22, borderRadius: 11, backgroundColor: Palette.accentInk, borderWidth: 1, borderColor: "rgba(219,239,144,0.35)", flexDirection: "row", alignItems: "center", gap: 4 },
          bubbleB,
        ]}
      >
        {[1, 0.6, 0.3].map((o, i) => (
          <View key={i} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: Palette.accent, opacity: o }} />
        ))}
      </Animated.View>
    </View>
  );
}

/** Small round icon holder used on the tiles. */
export function TileBadge({ children, tone = "dark" }: { children: React.ReactNode; tone?: "dark" | "light" }) {
  return (
    <View
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: tone === "dark" ? "rgba(14,19,0,0.85)" : "rgba(255,255,255,0.75)",
      }}
    >
      {children}
    </View>
  );
}

/** Tiny pill for meta info ("Guided", "Soundscapes"). Sits on the dark top of a glow tile. */
export function MetaPill({ label }: { label: string }) {
  return (
    <View
      style={{
        paddingHorizontal: 10,
        height: 24,
        borderRadius: 12,
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.10)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.14)",
      }}
    >
      <Text style={{ fontFamily: "Urbanist_600SemiBold", fontSize: 11, color: "#E6E6EA" }}>{label}</Text>
    </View>
  );
}

/* ------------------------------------------------------------- Mood faces */

export type MoodFaceId = "great" | "good" | "okay" | "low" | "hard";

/** Mouth / eye geometry per mood, on a 40×40 face. */
const FACE: Record<MoodFaceId, { mouth: string; eyes: "happy" | "dot" | "sad"; brows?: string }> = {
  great: { mouth: "M12 22c2.5 6 13.5 6 16 0", eyes: "happy" },
  good: { mouth: "M13 23c3 3.5 11 3.5 14 0", eyes: "dot" },
  okay: { mouth: "M14 25h12", eyes: "dot" },
  low: { mouth: "M14 27c3-2.5 9-2.5 12 0", eyes: "dot" },
  hard: { mouth: "M13 28c3-4.5 11-4.5 14 0", eyes: "sad", brows: "M11 15.5l5-2M29 15.5l-5-2" },
};

/** A soft glowing face that expresses one of the five check-in moods. Gently lifts when selected. */
export function MoodFace({
  mood,
  color,
  size = 34,
  selected = false,
}: {
  mood: MoodFaceId;
  color: string;
  size?: number;
  selected?: boolean;
}) {
  const f = FACE[mood];
  const sel = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    sel.value = withTiming(selected ? 1 : 0, { duration: 220, easing: Easing.out(Easing.back(2)) });
  }, [selected, sel]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: 1 + sel.value * 0.14 }, { translateY: -sel.value * 2 }] }));
  const ink = "#0E0E10";
  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          shadowColor: color,
          shadowOpacity: selected ? 0.9 : 0.55,
          shadowRadius: selected ? 12 : 7,
          shadowOffset: { width: 0, height: 0 },
          elevation: 6,
        },
        a,
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Circle cx={20} cy={20} r={19} fill={color} />
        {f.eyes === "happy" ? (
          <>
            <Path d="M11.5 16.5c1.2-2 3.8-2 5 0" stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
            <Path d="M23.5 16.5c1.2-2 3.8-2 5 0" stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          </>
        ) : (
          <>
            <Circle cx={14.5} cy={f.eyes === "sad" ? 17.5 : 16.5} r={2} fill={ink} />
            <Circle cx={25.5} cy={f.eyes === "sad" ? 17.5 : 16.5} r={2} fill={ink} />
          </>
        )}
        {f.brows && <Path d={f.brows} stroke={ink} strokeWidth={1.8} strokeLinecap="round" />}
        <Path d={f.mouth} stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}
