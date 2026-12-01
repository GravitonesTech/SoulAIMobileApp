/**
 * Soul AI illustration set.
 *
 * Original vector artwork drawn in the app's own language: a soft lime glow underneath,
 * fine line-work, lime "fact" fills and the four-point sparkle. Everything is SVG, so it is
 * crisp at any size and themable from `Palette`.
 *
 *   <Illustration name="chat" size={180} />
 *   <Illustration name="welcome" size={240} animated />
 */
import { Palette, fgA, isDark } from "@/constants/theme";
import React, { useEffect, useId } from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Rect, Stop } from "react-native-svg";

export type IllustrationName =
  | "welcome"
  | "personalize"
  | "journey"
  | "chat"
  | "conversations"
  | "therapist"
  | "search"
  | "calendar"
  | "reviews"
  | "sound"
  | "offline"
  | "error"
  | "community"
  | "mood"
  | "bell";

const A = Palette.accent; // lime
const AM = Palette.accentMid;
const AD = Palette.accentDeep;
const INK = Palette.accentInk;
const LINE = fgA(0.16);
const FG = isDark ? "#FFFFFF" : "#2B2B30";
const LINE_SOFT = fgA(0.08);

/** Four-point sparkle centred on (x, y). */
function Spark({ x, y, r = 6, fill = A, opacity = 1 }: { x: number; y: number; r?: number; fill?: string; opacity?: number }) {
  const k = r * 0.18;
  return (
    <Path
      d={`M${x} ${y - r}C${x + k} ${y - k} ${x + k} ${y - k} ${x + r} ${y}C${x + k} ${y + k} ${x + k} ${y + k} ${x} ${y + r}C${x - k} ${y + k} ${x - k} ${y + k} ${x - r} ${y}C${x - k} ${y - k} ${x - k} ${y - k} ${x} ${y - r}Z`}
      fill={fill}
      opacity={opacity}
    />
  );
}

/** Small "person" glyph: head + shoulders, as line art. */
function Person({ x, y, s = 1, stroke = A, fill = "none" }: { x: number; y: number; s?: number; stroke?: string; fill?: string }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={9 * s} stroke={stroke} strokeWidth={2} fill={fill} />
      <Path
        d={`M${x - 17 * s} ${y + 32 * s}C${x - 17 * s} ${y + 18 * s} ${x - 9 * s} ${y + 13 * s} ${x} ${y + 13 * s}C${x + 9 * s} ${y + 13 * s} ${x + 17 * s} ${y + 18 * s} ${x + 17 * s} ${y + 32 * s}`}
        stroke={stroke}
        strokeWidth={2}
        strokeLinecap="round"
        fill={fill}
      />
    </G>
  );
}

function Art({ name }: { name: IllustrationName }) {
  switch (name) {
    case "welcome":
      return (
        <G>
          <Circle cx={100} cy={82} r={62} stroke={LINE_SOFT} strokeWidth={1} fill="none" />
          <Circle cx={100} cy={82} r={46} stroke={LINE} strokeWidth={1} strokeDasharray="2 5" fill="none" />
          <Circle cx={100} cy={82} r={30} fill={A} />
          <Spark x={100} y={82} r={14} fill={INK} />
          <Circle cx={146} cy={82} r={4} fill={A} />
          <Circle cx={62} cy={46} r={3} fill={AM} />
          <Circle cx={58} cy={124} r={2.5} fill={fgA(0.5)} />
          <Spark x={150} y={34} r={6} opacity={0.8} />
          <Spark x={44} y={92} r={4} fill={FG} opacity={0.5} />
        </G>
      );

    case "personalize":
      return (
        <G>
          {[
            { y: 46, k: 0.72 },
            { y: 82, k: 0.38 },
            { y: 118, k: 0.58 },
          ].map(({ y, k }, i) => {
            const x0 = 42;
            const x1 = 158;
            const kx = x0 + (x1 - x0) * k;
            return (
              <G key={i}>
                <Rect x={x0} y={y - 6} width={x1 - x0} height={12} rx={6} fill={fgA(0.06)} stroke={LINE} />
                <Rect x={x0} y={y - 6} width={kx - x0} height={12} rx={6} fill={i === 1 ? AM : A} opacity={i === 1 ? 0.7 : 1} />
                <Circle cx={kx} cy={y} r={11} fill={FG} />
                <Circle cx={kx} cy={y} r={4} fill={INK} />
              </G>
            );
          })}
          <Spark x={164} y={24} r={7} />
          <Spark x={30} y={140} r={4} fill={FG} opacity={0.5} />
        </G>
      );

    case "journey":
      return (
        <G>
          <Circle cx={138} cy={46} r={22} fill={A} />
          <Circle cx={138} cy={46} r={32} stroke={A} strokeOpacity={0.35} fill="none" />
          <Circle cx={138} cy={46} r={44} stroke={A} strokeOpacity={0.15} fill="none" />
          <Path
            d="M28 148C64 148 58 116 92 112C124 108 112 84 132 70"
            stroke={A}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeDasharray="1 9"
            fill="none"
          />
          <Path d="M18 152H182" stroke={LINE} strokeWidth={1} />
          <Circle cx={28} cy={148} r={6} fill={FG} />
          <Spark x={60} y={50} r={6} fill={FG} opacity={0.55} />
          <Spark x={176} y={102} r={5} opacity={0.8} />
        </G>
      );

    case "chat":
      return (
        <G>
          <Path d="M30 40h92a16 16 0 0 1 16 16v24a16 16 0 0 1-16 16H58l-16 14V96h-12a16 16 0 0 1-16-16V56a16 16 0 0 1 16-16z" fill={fgA(0.06)} stroke={LINE} />
          <Line x1={36} y1={60} x2={110} y2={60} stroke={fgA(0.3)} strokeWidth={4} strokeLinecap="round" />
          <Line x1={36} y1={76} x2={88} y2={76} stroke={fgA(0.18)} strokeWidth={4} strokeLinecap="round" />
          <Path d="M88 92h76a14 14 0 0 1 14 14v18a14 14 0 0 1-14 14h-6v12l-14-12H88a14 14 0 0 1-14-14v-18a14 14 0 0 1 14-14z" fill={A} />
          <Circle cx={106} cy={115} r={4} fill={INK} />
          <Circle cx={122} cy={115} r={4} fill={INK} opacity={0.6} />
          <Circle cx={138} cy={115} r={4} fill={INK} opacity={0.3} />
          <Spark x={168} y={50} r={7} />
        </G>
      );

    case "conversations":
      return (
        <G>
          <Rect x={52} y={26} width={112} height={40} rx={20} fill={fgA(0.04)} stroke={LINE_SOFT} />
          <Rect x={42} y={58} width={120} height={42} rx={21} fill={fgA(0.07)} stroke={LINE} />
          <Rect x={32} y={92} width={128} height={46} rx={23} fill={A} />
          <Circle cx={56} cy={115} r={11} fill={INK} />
          <Spark x={56} y={115} r={6} fill={A} />
          <Line x1={76} y1={109} x2={136} y2={109} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.7} />
          <Line x1={76} y1={122} x2={114} y2={122} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.35} />
          <Spark x={176} y={36} r={6} opacity={0.8} />
        </G>
      );

    case "therapist":
      return (
        <G>
          <Circle cx={100} cy={84} r={58} fill={fgA(0.03)} stroke={LINE_SOFT} />
          <Person x={70} y={70} s={1.15} stroke={fgA(0.55)} />
          <Person x={130} y={70} s={1.15} stroke={A} />
          <Path d="M100 76c-3.5-6-12-4.5-12 2 0 5 7 9 12 13 5-4 12-8 12-13 0-6.5-8.5-8-12-2z" fill={A} />
          <Spark x={160} y={30} r={7} />
          <Spark x={36} y={122} r={4} fill={FG} opacity={0.5} />
        </G>
      );

    case "search":
      return (
        <G>
          <Circle cx={88} cy={76} r={40} fill={fgA(0.04)} stroke={LINE} strokeWidth={2} />
          <Circle cx={88} cy={76} r={28} stroke={LINE_SOFT} strokeDasharray="2 5" fill="none" />
          <Line x1={118} y1={106} x2={148} y2={136} stroke={A} strokeWidth={10} strokeLinecap="round" />
          <Spark x={88} y={76} r={12} />
          <Circle cx={160} cy={52} r={3} fill={AM} />
          <Spark x={44} y={132} r={4} fill={FG} opacity={0.5} />
        </G>
      );

    case "calendar":
      return (
        <G>
          <Rect x={38} y={34} width={124} height={112} rx={20} fill={fgA(0.05)} stroke={LINE} />
          <Rect x={38} y={34} width={124} height={28} rx={14} fill={fgA(0.08)} />
          <Line x1={68} y1={26} x2={68} y2={42} stroke={FG} strokeWidth={3} strokeLinecap="round" />
          <Line x1={132} y1={26} x2={132} y2={42} stroke={FG} strokeWidth={3} strokeLinecap="round" />
          {[0, 1, 2, 3].map((c) =>
            [0, 1, 2].map((r) => {
              const cx = 62 + c * 25;
              const cy = 80 + r * 22;
              const on = c === 2 && r === 1;
              return on ? (
                <G key={`${c}${r}`}>
                  <Circle cx={cx} cy={cy} r={12} fill={A} />
                  <Path d={`M${cx - 5} ${cy}l3.5 3.5 6.5-7`} stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </G>
              ) : (
                <Circle key={`${c}${r}`} cx={cx} cy={cy} r={3} fill={fgA(0.22)} />
              );
            }),
          )}
          <Spark x={172} y={30} r={7} />
        </G>
      );

    case "reviews":
      return (
        <G>
          <Path
            d="M100 36l13 27 30 4-22 21 5 30-26-14-26 14 5-30-22-21 30-4z"
            fill={A}
          />
          <Path d="M100 36l13 27 30 4-22 21 5 30-26-14" stroke={INK} strokeOpacity={0.15} fill="none" />
          <Circle cx={100} cy={80} r={62} stroke={LINE_SOFT} fill="none" />
          <Spark x={156} y={40} r={6} />
          <Spark x={46} y={120} r={5} fill={FG} opacity={0.5} />
          <Spark x={150} y={128} r={4} opacity={0.6} />
        </G>
      );

    case "sound":
      return (
        <G>
          <Circle cx={100} cy={80} r={56} fill={fgA(0.04)} stroke={LINE} />
          {[18, 34, 52, 30, 44, 22, 14].map((h, i) => (
            <Rect key={i} x={64 + i * 11} y={80 - h / 2} width={6} height={h} rx={3} fill={i === 2 || i === 4 ? A : fgA(0.45)} />
          ))}
          <Spark x={160} y={30} r={7} />
          <Circle cx={40} cy={126} r={3} fill={AM} />
        </G>
      );

    case "community":
      return (
        <G>
          <Person x={100} y={56} s={1.1} stroke={A} fill="none" />
          <Person x={56} y={76} s={0.9} stroke={fgA(0.45)} />
          <Person x={144} y={76} s={0.9} stroke={fgA(0.45)} />
          <Path d="M40 136c20-10 100-10 120 0" stroke={LINE} fill="none" />
          <Spark x={100} y={20} r={7} />
        </G>
      );

    case "mood":
      return (
        <G>
          <Rect x={30} y={40} width={140} height={96} rx={22} fill={Palette.mist} />
          {[0.35, 0.5, 0.3, 0.6, 0.7, 0.9, 0.8].map((k, i) => (
            <Rect key={i} x={46 + i * 17} y={122 - 60 * k} width={11} height={60 * k} rx={5} fill={i >= 5 ? Palette.accentText : AM} opacity={i >= 5 ? 1 : 0.35} />
          ))}
          <Spark x={166} y={30} r={8} />
        </G>
      );

    case "bell":
      return (
        <G>
          <Circle cx={100} cy={78} r={58} fill={fgA(0.03)} stroke={LINE_SOFT} />
          <Path
            d="M100 38c-17 0-28 13-28 30v18l-9 14h74l-9-14V68c0-17-11-30-28-30z"
            fill={fgA(0.06)}
            stroke={LINE}
            strokeWidth={2}
          />
          <Path d="M90 104a10 10 0 0 0 20 0" stroke={A} strokeWidth={3} strokeLinecap="round" fill="none" />
          <Circle cx={124} cy={46} r={11} fill={A} />
          <Spark x={158} y={30} r={6} />
          <Spark x={44} y={118} r={4} fill={FG} opacity={0.5} />
        </G>
      );

    case "offline":
      return (
        <G>
          <Path d="M52 92a48 48 0 0 1 96 0" stroke={fgA(0.18)} strokeWidth={8} strokeLinecap="round" fill="none" />
          <Path d="M70 100a30 30 0 0 1 60 0" stroke={fgA(0.32)} strokeWidth={8} strokeLinecap="round" fill="none" />
          <Circle cx={100} cy={112} r={9} fill={A} />
          <Line x1={58} y1={52} x2={142} y2={136} stroke={Palette.sos} strokeWidth={6} strokeLinecap="round" />
          <Spark x={164} y={36} r={5} fill={FG} opacity={0.5} />
        </G>
      );

    case "error":
    default:
      return (
        <G>
          <Circle cx={100} cy={80} r={44} fill="rgba(255,154,144,0.10)" stroke={Palette.sosBorder} />
          <Line x1={100} y1={58} x2={100} y2={86} stroke={Palette.sos} strokeWidth={8} strokeLinecap="round" />
          <Circle cx={100} cy={102} r={5} fill={Palette.sos} />
          <Spark x={156} y={36} r={6} fill={FG} opacity={0.5} />
          <Spark x={46} y={124} r={4} opacity={0.6} />
        </G>
      );
  }
}

export function Illustration({
  name,
  size = 180,
  animated = false,
  glow = true,
  style,
}: {
  name: IllustrationName;
  /** Width in px; height follows the 200×160 art board. */
  size?: number;
  /** Gentle float — use on hero illustrations, not in lists. */
  animated?: boolean;
  /** Soft lime light underneath the art. */
  glow?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const id = useId().replace(/:/g, "");
  const y = useSharedValue(0);

  useEffect(() => {
    if (!animated) return;
    y.value = withRepeat(withTiming(-6, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [animated, y]);

  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const height = (size * 160) / 200;

  return (
    <View
      style={[{ width: size, height }, style]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Animated.View style={animated ? floatStyle : undefined}>
        <Svg width={size} height={height} viewBox="0 0 200 160">
          {glow && (
            <>
              <Defs>
                <RadialGradient id={`g${id}`} cx="50%" cy="62%" rx="52%" ry="50%">
                  <Stop offset="0" stopColor={isDark ? AM : "#C9E26F"} stopOpacity={isDark ? 0.34 : 0.45} />
                  <Stop offset="0.55" stopColor={isDark ? AD : "#E6F1BF"} stopOpacity={isDark ? 0.22 : 0.3} />
                  <Stop offset="1" stopColor={Palette.black} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect x={0} y={0} width={200} height={160} fill={`url(#g${id})`} />
            </>
          )}
          <Art name={name} />
        </Svg>
      </Animated.View>
    </View>
  );
}
